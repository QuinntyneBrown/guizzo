using System.Collections.Concurrent;
using System.Net;
using System.Text.Json;
using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record Receipt(string? JobId, string? Status, bool Deduplicated);
public record RunReport(string? Agent, long? Turns, long? InputTokens, long? OutputTokens, decimal? CostUsd);
public record ResultReport(string? Summary);
public record WaitingReport(string? Reason, string? Message, string? Agent, DateTimeOffset? Until);
public record JobRead(string? JobId, string? Status, RunReport? Run, ResultReport? Result, WaitingReport? Waiting, bool CancelRequested);
public record JobRow(string JobId, string? Title);
public record JobPage(List<JobRow>? Items);
public record ArtifactRow(string Id, string Name);

/// <summary>
/// Sends, resends, looks up and follows dispatches. Every step reads its facts from storage,
/// so a restart continues where the last pass stopped.
/// </summary>
public class Courier(Store store, Tutti tutti)
{
    public static readonly TimeSpan ReplayWindow = TimeSpan.FromHours(23);
    static readonly string[] Statuses = ["queued", "running", "blocked", "succeeded", "failed", "cancelled"];

    readonly ConcurrentDictionary<string, bool> busy = new();
    readonly ConcurrentDictionary<string, DateTime> read = new();
    readonly ConcurrentDictionary<string, (int Count, DateTime Until)> failing = new();
    readonly ConcurrentDictionary<string, Task> streams = new();
    readonly CancellationTokenSource stopping = new();

    public void Stop() => stopping.Cancel();

    /// <summary>One pass: reconcile what is unfinished, then follow what is running.</summary>
    public async Task Pass()
    {
        var work = store.Read(w => w.Dispatches.Where(Dispatches.IsOpen)
            .Select(d => (d.Id, d.Status, d.JobId, d.FirstSentAt, d.RetryAt, Stopped: w.Get("stopped", false))).ToList());
        foreach (var d in work)
        {
            if (d.JobId != null)
            {
                await Read(d.Id, force: false);
                if (d.Status == "running") Listen(d.Id);
            }
            else if (d.Status == "pending")
            {
                if (store.Now - d.FirstSentAt >= ReplayWindow) await Lookup(d.Id);
                else if (!d.Stopped && !(d.RetryAt > store.Now)) await Send(d.Id);
            }
        }
    }

    /// <summary>Posts the committed bytes under the committed key.</summary>
    public async Task Send(string id)
    {
        if (!busy.TryAdd(id, true)) return;
        try
        {
            var request = store.Read(w =>
            {
                var d = w.Dispatch(id);
                return d.Status == "pending" && d.JobId == null && !w.Get("stopped", false) && tutti.Halted(w) == null
                    && w.Now - d.FirstSentAt < ReplayWindow && tutti.Destination(w) == d.Destination
                    ? new { d.Body, d.Key, Again = d.Failures > 0 } : null;
            });
            if (request == null) return;
            store.Write(w => w.Audit(id, "guizzo", request.Again ? "Resent the same request" : "Sent", "Awaiting the answer"));
            var answer = await tutti.Send(HttpMethod.Post, "api/jobs", request.Body, request.Key);
            store.Write(w => Answered(w, w.Dispatch(id), answer));
        }
        finally { busy.TryRemove(id, out _); }
    }

    static void Answered(World world, Dispatch d, Answer? answer)
    {
        if (d.Status != "pending") return;
        if (answer?.Ok == true)
        {
            var receipt = answer.Read<Receipt>();
            var status = receipt?.Status?.ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(receipt?.JobId) || status == null || !Statuses.Contains(status))
            {
                Delay(world, d, "Tutti's answer was not recognised.");
                return;
            }
            if (world.Dispatches.Find(o => o.Id != d.Id && o.JobId == receipt.JobId) is { } original)
            {
                d.Error = $"Tutti already had this job from dispatch {original.Id}. Nothing was sent twice.";
                Dispatches.Change(world, d, "rejected", "tutti", "Deduplicated against " + original.Id);
                return;
            }
            d.JobId = receipt.JobId;
            d.Error = null;
            d.RetryAt = null;
            var next = status is "queued" or "running" or "blocked" ? status : "queued";
            Dispatches.Change(world, d, next, "tutti", receipt.Deduplicated ? "Accepted (already known)" : "Accepted");
            return;
        }
        var detail = answer == null ? "" : Problem(answer.Body);
        // Refusals that change no state are answers too, so they are recorded.
        if (answer?.Status is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden or HttpStatusCode.MisdirectedRequest
            or HttpStatusCode.TooManyRequests)
            world.Audit(d.Id, "tutti", "Refused " + (int)answer.Status, "Still pending");
        switch (answer?.Status)
        {
            case HttpStatusCode.BadRequest or HttpStatusCode.RequestEntityTooLarge:
                d.Error = "Tutti refused the request. Nothing is running. Change the item and review it again. " + detail;
                Dispatches.Change(world, d, "rejected", "tutti", "Refused " + (int)answer.Status);
                break;
            case HttpStatusCode.UnprocessableEntity:
                d.Error = "Guizzo defect: the idempotency key was reused with other bytes. Sending stopped. " + detail;
                Dispatches.Change(world, d, "defect", "tutti", "Refused 422");
                break;
            case HttpStatusCode.Unauthorized:
                d.Error = "Tutti refused the token. Nothing is running from this request. Replace the token.";
                break;
            case HttpStatusCode.Forbidden or HttpStatusCode.MisdirectedRequest:
                d.Error = "The Tutti connection is configured wrongly. Fix it in Settings, then test the connection.";
                break;
            case HttpStatusCode.TooManyRequests:
                d.RetryAt = world.Now + (answer.RetryAfter ?? TimeSpan.FromSeconds(60));
                d.Error = "Tutti is rate limiting. Guizzo waits before trying again.";
                break;
            default:
                Delay(world, d, "No answer from Tutti. The job may or may not exist. Guizzo resends the same request and key.");
                break;
        }
    }

    static void Delay(World world, Dispatch d, string what)
    {
        d.Failures++;
        d.RetryAt = world.Now + TimeSpan.FromSeconds(Math.Min(3600, 5 * Math.Pow(2, d.Failures - 1)));
        d.Error = what;
        world.Audit(d.Id, "guizzo", "No confirmation", $"Attempt {d.Failures}; next after {d.RetryAt:u}");
    }

    static string Problem(string body)
    {
        try
        {
            using var json = JsonDocument.Parse(body);
            var root = json.RootElement;
            var text = root.TryGetProperty("detail", out var detail) ? detail.GetString() ?? "" : "";
            if (root.TryGetProperty("errors", out var errors) && errors.ValueKind == JsonValueKind.Object)
                text += " " + string.Join(" ", errors.EnumerateObject().Select(e => e.Name + ": " + e.Value));
            return text.Trim();
        }
        catch (JsonException) { return ""; }
    }

    /// <summary>After the replay window a resend could create a second job, so search instead.</summary>
    async Task Lookup(string id)
    {
        if (store.Read(tutti.Halted) != null) return;
        var answer = await tutti.Send(HttpMethod.Get, "api/jobs?q=" + Uri.EscapeDataString("gz-" + id));
        if (answer?.Ok != true) return;
        var matches = answer.Read<JobPage>()?.Items?.Where(j => j.Title?.Contains($"[gz-{id}]") == true).ToList() ?? [];
        store.Write(w =>
        {
            var d = w.Dispatch(id);
            if (d.Status != "pending") return;
            if (matches.Count == 1)
            {
                d.JobId = matches[0].JobId;
                d.Error = null;
                Dispatches.Change(w, d, "queued", "guizzo", "Found the job by its dispatch ID");
                return;
            }
            d.Error = "No job with this dispatch ID was found. It may still have run. The reservation is kept until you decide.";
            Dispatches.Change(w, d, "ambiguous", "guizzo", "Lookup matched " + matches.Count + " jobs");
        });
    }

    /// <summary>Reads the job; only this changes a linked dispatch's state.</summary>
    public async Task Read(string id, bool force)
    {
        if (!force && read.TryGetValue(id, out var last) && DateTime.UtcNow - last < TimeSpan.FromSeconds(1)) return;
        if (!force && failing.TryGetValue(id, out var fault) && DateTime.UtcNow < fault.Until) return;
        read[id] = DateTime.UtcNow;
        var jobId = store.Read(w => w.Dispatches.Find(d => d.Id == id) is { JobId: { } job } d && Dispatches.IsOpen(d)
            && tutti.Destination(w) == d.Destination ? job : null);
        if (jobId == null || !Guid.TryParse(jobId, out _)) return;
        var answer = await tutti.Send(HttpMethod.Get, "api/jobs/" + jobId);
        // Reads that keep failing are spaced further apart, up to five minutes.
        if (answer == null || (int)answer.Status >= 500)
        {
            var count = failing.GetValueOrDefault(id).Count + 1;
            failing[id] = (count, DateTime.UtcNow + TimeSpan.FromSeconds(Math.Min(300, Math.Pow(2, count))));
            return;
        }
        failing.TryRemove(id, out _);
        if (answer.Status == HttpStatusCode.NotFound)
        {
            store.Write(w =>
            {
                var d = w.Dispatch(id);
                if (!Dispatches.IsOpen(d)) return;
                d.Error = "Tutti does not know this job. It is not treated as cancelled and its reservation is kept.";
                Dispatches.Change(w, d, "unknown", "tutti", "Job not found");
            });
            return;
        }
        var job = answer.Ok ? answer.Read<JobRead>() : null;
        if (job?.JobId != jobId || job.Status == null || !Statuses.Contains(job.Status.ToLowerInvariant())) return;
        var status = job.Status.ToLowerInvariant();
        var final = status is "succeeded" or "failed" or "cancelled";
        var attempts = final ? await Attempts(jobId) : null;
        var artifacts = final ? await Artifacts(jobId) : null;
        var output = await Output(jobId);
        store.Write(w => Apply(w, w.Dispatch(id), job, status, attempts, artifacts, output));
    }

    static void Apply(World world, Dispatch d, JobRead job, string status, List<Attempt>? attempts, List<string>? artifacts, List<string>? output)
    {
        if (!Dispatches.IsOpen(d)) return;
        var run = job.Run;
        if (run?.Agent != null)
        {
            d.Agent = run.Agent;
            if (run.Agent != d.Provider && !d.Substituted)
            {
                d.Substituted = true;
                world.Audit(d.Id, "tutti", "A different agent ran", run.Agent);
            }
        }
        d.Turns = run?.Turns ?? d.Turns;
        d.InputTokens = run?.InputTokens ?? d.InputTokens;
        d.OutputTokens = run?.OutputTokens ?? d.OutputTokens;
        d.CostUsd = run?.CostUsd ?? d.CostUsd;
        d.Summary = job.Result?.Summary ?? d.Summary;
        if (artifacts != null) d.Artifacts = artifacts;
        if (output != null) d.Output = output;
        d.CancelRequested = job.CancelRequested || d.CancelRequested;
        var waiting = job.Waiting?.Reason;
        if (waiting != d.Waiting && waiting != null) world.Audit(d.Id, "tutti", "Waiting", waiting);
        d.Waiting = waiting;
        d.WaitingUntil = job.Waiting?.Until;
        var agent = job.Waiting?.Agent ?? d.Provider;
        if (waiting is "agent-limit" or "agent-signed-out" or "missing-capabilities") Block(world, agent, waiting, job.Waiting?.Until);
        else if (status is "running" or "succeeded" && world.Blocks.Find(b => b.Provider == (d.Agent ?? d.Provider)) is { } block)
            world.Remove(world.Blocks, block);
        d.Error = null;
        if (status is "succeeded" or "failed" or "cancelled")
        {
            d.Status = status;
            d.CancelRequested = false;
            world.Audit(d.Id, "tutti", "Finished", Dispatches.Label(d));
            world.Note(d.ItemId, status == "succeeded" ? "Job succeeded; awaiting your review" : "Job " + status);
            Dispatches.Settle(world, d, attempts is { Count: > 0 } ? attempts : null);
        }
        else Dispatches.Change(world, d, status, "tutti", "Status changed");
    }

    static void Block(World world, string provider, string reason, DateTimeOffset? until)
    {
        if (world.Blocks.Find(b => b.Provider == provider) is { } block)
        {
            block.Reason = reason;
            block.Until = until;
        }
        else world.Add(world.Blocks, new ProviderBlock { Provider = provider, Reason = reason, Until = until, At = world.Now });
    }

    /// <summary>Usage of each attempt from the job's history, or null.</summary>
    async Task<List<Attempt>?> Attempts(string jobId)
    {
        var answer = await tutti.Send(HttpMethod.Get, $"api/jobs/{jobId}/events");
        if (answer?.Ok != true) return null;
        try
        {
            using var json = JsonDocument.Parse(answer.Body);
            var result = new List<Attempt>();
            foreach (var entry in json.RootElement.EnumerateArray())
            {
                var type = entry.TryGetProperty("type", out var name) ? name.GetString() : null;
                if (type is not ("JobCompleted" or "JobRequeued") || !entry.TryGetProperty("run", out var run)) continue;
                var report = run.Deserialize<RunReport>(Json.Options)!;
                result.Add(new(result.Count + 1, report.InputTokens + report.OutputTokens, report.CostUsd));
            }
            return result;
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException) { return null; }
    }

    async Task<List<string>?> Artifacts(string jobId)
    {
        var answer = await tutti.Send(HttpMethod.Get, $"api/jobs/{jobId}/artifacts");
        if (answer?.Ok != true) return null;
        return answer.Read<List<ArtifactRow>>()?.Select(a => a.Name).Take(100).ToList();
    }

    async Task<List<string>?> Output(string jobId)
    {
        var answer = await tutti.Send(HttpMethod.Get, $"api/jobs/{jobId}/output");
        if (answer?.Ok != true) return null;
        try
        {
            using var json = JsonDocument.Parse(answer.Body);
            var lines = json.RootElement.ValueKind == JsonValueKind.Array ? json.RootElement : json.RootElement.GetProperty("lines");
            return lines.EnumerateArray()
                .Select(l => l.ValueKind == JsonValueKind.String ? l.GetString()! : l.GetProperty("text").GetString() ?? "")
                .TakeLast(500).ToList();
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException or KeyNotFoundException) { return null; }
    }

    /// <summary>Asks Tutti once to cancel one job. Only a final status read later ends the dispatch.</summary>
    public async Task Cancel(string id)
    {
        if (!busy.TryAdd("cancel:" + id, true)) return;
        try
        {
            var jobId = store.Read(w => w.Dispatches.Find(d => d.Id == id) is { JobId: { } job, CancelRequested: false } d
                && Dispatches.IsOpen(d) && tutti.Destination(w) == d.Destination ? job : null);
            if (jobId == null || !Guid.TryParse(jobId, out _)) return;
            var answer = await tutti.Send(HttpMethod.Post, $"api/jobs/{jobId}/cancel");
            store.Write(w =>
            {
                var d = w.Dispatch(id);
                if (!Dispatches.IsOpen(d)) return;
                if (answer?.Ok == true)
                {
                    d.CancelRequested = true;
                    d.Error = null;
                    w.Audit(id, "tutti", "Cancel answered", "Waiting for a final status");
                }
                else
                {
                    d.Error = answer?.Status == HttpStatusCode.Conflict
                        ? "The job had already finished. Its state is read again."
                        : "The cancel request got no confirmation. The job may still be running.";
                    w.Audit(id, "guizzo", "Cancel not confirmed", answer == null ? "No answer" : ((int)answer.Status).ToString());
                }
            });
        }
        finally { busy.TryRemove("cancel:" + id, out _); }
        await Read(id, force: true);
    }

    /// <summary>Follows one running job's stream, resuming from the last event received.</summary>
    void Listen(string id)
    {
        if (streams.TryGetValue(id, out var running) && !running.IsCompleted) return;
        if (streams.Count(s => !s.Value.IsCompleted) >= 20) return;
        streams[id] = Task.Run(async () =>
        {
            var (jobId, cursor) = store.Read(w => (w.Dispatch(id).JobId, w.Dispatch(id).Cursor));
            if (jobId == null) return;
            await using var stream = await tutti.Stream(jobId, cursor, stopping.Token);
            if (stream == null) return;
            using var reader = new StreamReader(stream);
            string? eventId = null, name = null, data = null;
            try
            {
                while (await reader.ReadLineAsync(stopping.Token) is { } line)
                {
                    if (line.StartsWith("id: ")) eventId = line[4..];
                    else if (line.StartsWith("event: ")) name = line[7..];
                    else if (line.StartsWith("data: ")) data = line[6..];
                    else if (line == "" && name != null)
                    {
                        Receive(id, eventId, name, data);
                        if (name == "status") await Read(id, force: true);
                        if (name == "end") break;
                        name = data = null;
                    }
                }
            }
            catch (Exception ex) when (ex is IOException or OperationCanceledException or HttpRequestException) { }
        });
    }

    void Receive(string id, string? eventId, string name, string? data) => store.Write(w =>
    {
        var d = w.Dispatch(id);
        if (!Dispatches.IsOpen(d)) return;
        if (name == "reset") d.Output = [];
        if (name == "output" && data != null)
        {
            try
            {
                using var json = JsonDocument.Parse(data);
                if (json.RootElement.TryGetProperty("text", out var text))
                    d.Output = [.. d.Output.TakeLast(499), text.GetString() ?? ""];
            }
            catch (JsonException) { }
        }
        if (eventId != null) d.Cursor = eventId;
    });
}
