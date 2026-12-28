using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record PreviewInput(string? ItemId);
public record StopInput(bool Stopped);
public record ResolveInput(string? Outcome, decimal? Amount);
public record EvidenceInput(List<string>? Verdicts);
public record QueueInput(
    bool Enabled, List<string>? Providers, List<string>? Repositories, int? MaxJobs, decimal? MaxAmount, int? Concurrency, DateTimeOffset? Expires);

public static class ExecutionEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store, Tutti tutti, Courier courier, Workflows workflows, Secrets secrets, Task reconciled)
    {
        object? Callback(World w) => w.Get("callbackUrl", "") is { Length: > 0 } url && secrets.CallbackSecret is { Length: > 0 } secret
            ? new { url, secret } : null;

        object Shown(World w, Dispatch dispatch)
        {
            var item = w.Item(dispatch.ItemId);
            var preview = dispatch.Status == "preview";
            return new
            {
                id = dispatch.Id, itemId = item.Id, title = item.Title, body = Mask(dispatch.Body), status = dispatch.Status,
                jobId = dispatch.JobId, sample = item.Sample,
                destination = preview ? tutti.Destination(w) : dispatch.Destination, configured = tutti.Configured(w), provider = dispatch.Provider,
                account = w.Account(dispatch.AccountId).Label,
                holds = preview ? Planning.Ranking.Build(w).Single(p => p.ItemId == item.Id).Fits : [],
                timeLimitSeconds = item.TimeLimitSeconds, publish = item.Publish, key = dispatch.Key,
            };
        }

        api.MapPost("/dispatch/previews", (PreviewInput input) => store.Write(w =>
            Shown(w, Dispatches.Preview(w, input.ItemId ?? "", tutti.Destination(w), Callback(w)))));
        api.MapGet("/dispatch/previews/{id}", (string id) => store.Read(w => Shown(w, w.Dispatch(id))));
        api.MapDelete("/dispatch/previews/{id}", (string id) => store.Write(w =>
        {
            if (w.Dispatches.Find(d => d.Id == id && d.Status == "preview") is { } preview) w.Remove(w.Dispatches, preview);
            return new { id };
        }));
        api.MapPost("/dispatch/{id}/confirm", async (string id) =>
        {
            // Open dispatches from before a restart are reconciled before anything new is sent.
            await reconciled;
            store.Write(w =>
            {
                var dispatch = w.Dispatch(id);
                if (dispatch.Status != "preview") return;
                if (!tutti.Configured(w)) throw new Invalid("connection", "Tutti is not configured. Nothing was sent.");
                if (tutti.Halted(w) is { } halted) throw new Invalid("connection", halted + " Nothing was sent.");
                Dispatches.Confirm(w, dispatch, tutti.Destination(w));
            });
            await courier.Send(id);
            return store.Read(w => View(w.Dispatch(id)));
        });
        api.MapPost("/dispatch/stop", (StopInput input) => store.Write(w =>
        {
            w.Set("stopped", input.Stopped);
            w.Audit(null, "owner", input.Stopped ? "Dispatch stopped" : "Dispatch resumed", "No job was cancelled");
            return new { input.Stopped };
        }));
        api.MapPost("/dispatch/{id}/refresh", async (string id) =>
        {
            var pending = store.Read(w => w.Dispatch(id) is { Status: "pending", JobId: null });
            if (pending) await courier.Send(id);
            else await courier.Read(id, force: true);
            return store.Read(w => View(w.Dispatch(id)));
        });
        api.MapPost("/dispatch/{id}/cancel", async (string id) =>
        {
            store.Write(w =>
            {
                var dispatch = w.Dispatch(id);
                if (dispatch.JobId == null || !Dispatches.IsOpen(dispatch)) throw new Invalid("dispatch", "There is no job to cancel.");
                if (dispatch.CancelRequested) throw new Invalid("dispatch", "A cancel was already requested.");
                w.Audit(id, "owner", "Cancel requested", "Sending one cancel request");
            });
            await courier.Cancel(id);
            return store.Read(w => View(w.Dispatch(id)));
        });
        api.MapPost("/dispatch/{id}/retry-preview", (string id) => store.Write(w =>
        {
            var old = w.Dispatch(id);
            if (!Dispatches.IsFinal(old) || old.Status is "succeeded" or "closed")
                throw new Invalid("dispatch", "Resolve this dispatch before retrying. Only failed, cancelled or refused work is retried.");
            var dispatch = Dispatches.Preview(w, old.ItemId, tutti.Destination(w), Callback(w));
            w.Audit(dispatch.Id, "owner", "Retry of " + old.Id, "New dispatch ID and key");
            return new { id = dispatch.Id, itemId = old.ItemId };
        }));
        api.MapPost("/dispatch/{id}/resolve", (string id, ResolveInput input) => store.Write(w =>
        {
            var dispatch = w.Dispatch(id);
            if (dispatch.Status is not ("ambiguous" or "unknown" or "defect" or "pending"))
                throw new Invalid("dispatch", "This dispatch doesn't need a decision.");
            new Checks().Require(input.Outcome is "ran" or "did-not-run", "outcome", "Say whether it ran.")
                .Require(input.Amount is null or >= 0, "amount", "Enter an amount of 0 or more.").ThrowIfAny();
            var ran = input.Outcome == "ran";
            dispatch.Status = ran ? "failed" : "released";
            dispatch.Error = ran ? "Closed by you as having run. The estimate is recorded as unconfirmed." : "Closed by you as not run. The hold was released.";
            w.Audit(id, "owner", "Resolved", ran ? "It ran" : "It did not run");
            Dispatches.Settle(w, dispatch);
            if (ran && input.Amount is { } used)
                foreach (var entry in w.Usages.Where(u => u.DispatchId == id)) entry.Amount = used;
            return View(dispatch);
        }));
        api.MapPost("/dispatch/{id}/substitution", (string id) => store.Write(w =>
        {
            var dispatch = w.Dispatch(id);
            dispatch.SubstitutionAcknowledged = true;
            w.Audit(id, "owner", "Different agent acknowledged", dispatch.Agent ?? "");
            return View(dispatch);
        }));
        api.MapGet("/dispatch/{id}/history", (string id) => store.Read(w =>
        {
            var dispatch = w.Dispatch(id);
            var item = "Approved " + dispatch.ItemId;
            var approval = w.Db.Audit.Where(a => a.DispatchId == null && a.Event == item).ToList()
                .Where(a => a.At <= dispatch.CreatedAt).TakeLast(1);
            return approval.Concat(w.Db.Audit.Where(a => a.DispatchId == id).OrderBy(a => a.Id).ToList())
                .Select(a => new { a.At, a.Actor, @event = a.Event, a.Outcome, dispatchId = id });
        }));

        api.MapPost("/dispatch/{id}/evidence", (string id, EvidenceInput input) => store.Write(w =>
        {
            var dispatch = w.Dispatch(id);
            if (dispatch.Status != "succeeded") throw new Invalid("dispatch", "There is no evidence waiting for review.");
            var item = w.Item(dispatch.ItemId);
            var verdicts = input.Verdicts ?? [];
            new Checks().Require(verdicts.Count == item.Checks.Count && verdicts.All(v => v is "accepted" or "rejected" or ""),
                "verdicts", "Give a verdict for each check.").ThrowIfAny();
            item.Checks = [.. item.Checks.Select((c, i) => new AcceptanceCheck { Text = c.Text, Verdict = verdicts[i] == "" ? null : verdicts[i] })];
            item.Version++;
            w.Audit(id, "owner", "Evidence reviewed", $"{verdicts.Count(v => v == "accepted")} of {verdicts.Count} accepted");
            return View(dispatch);
        }));
        api.MapPost("/dispatch/{id}/return", (string id) => store.Write(w =>
        {
            var dispatch = w.Dispatch(id);
            if (dispatch.Status != "succeeded") throw new Invalid("dispatch", "There is no evidence waiting for review.");
            dispatch.Status = "failed";
            var item = w.Item(dispatch.ItemId);
            item.Approved = false;
            item.ApprovedAt = null;
            item.Version++;
            w.Audit(id, "owner", "Evidence rejected", "Returned to the backlog");
            w.Note(item.Id, "Evidence rejected; the work is back in the backlog");
            return View(dispatch);
        }));
        api.MapPost("/work/{id}/close", (string id) => store.Write(w =>
        {
            var item = w.Item(id);
            var dispatch = w.Dispatches.Where(d => d.ItemId == id && d.Status == "succeeded").MaxBy(d => d.CreatedAt)
                ?? throw new Invalid("evidence", "There is no finished job to accept.");
            if (item.Checks.FirstOrDefault(c => c.Verdict != "accepted") is { } unmet)
                throw new Invalid("checks", "Not closed. This acceptance check is not met: " + unmet.Text);
            item.ClosedAt = w.Now;
            item.Pinned = false;
            item.Version++;
            dispatch.Status = "closed";
            dispatch.AcceptedAt = w.Now;
            dispatch.AcceptedGoalId = item.GoalId;
            dispatch.AcceptedEffort = item.Effort;
            dispatch.Aligned = item.Contribution > 0 && w.Goals.Any(g => g.Id == item.GoalId && g.Status == "Active");
            w.Audit(dispatch.Id, "owner", "Evidence accepted", "Work closed");
            w.Note(item.Id, "Closed with accepted evidence from dispatch " + dispatch.Id);
            return View(dispatch);
        }));
        api.MapPost("/features/{id}/close", (string id) => store.Write(w =>
        {
            var feature = w.Features.Find(f => f.Id == id) ?? throw new Missing("The feature");
            if (w.Items.FirstOrDefault(i => i.FeatureId == id && i.ClosedAt == null) is { } open)
            {
                var check = open.Checks.FirstOrDefault(c => c.Verdict != "accepted")?.Text ?? "its evidence is not accepted";
                throw new Invalid("checks", $"Not closed. “{open.Title}” has an unmet acceptance check: {check}");
            }
            return new { feature.Id, closed = true };
        }));

        api.MapPut("/queue", (QueueInput input) => store.Write(w =>
        {
            var current = w.Get("queue", new QueueSettings());
            if (!input.Enabled)
            {
                w.Set("queue", current with { Enabled = false, Reason = "The queue is off." });
                w.Audit(null, "owner", "Queue turned off", "Nothing more is sent by the queue");
                return new { enabled = false };
            }
            new Checks().Require(input.Providers?.Count > 0 && input.Providers.All(Capacity.Providers.All.Contains), "providers", "Choose the allowed providers.")
                .Require(input.Repositories != null, "repositories", "List the allowed repositories, or none for work without one.")
                .Require(input.MaxJobs > 0, "maxJobs", "Enter the maximum number of jobs.")
                .Require(input.MaxAmount > 0, "maxAmount", "Enter the maximum amount per window.")
                .Require(input.Concurrency is > 0 and <= 10, "concurrency", "Enter how many jobs may be open at once, 1 to 10.")
                .Require(input.Expires > w.Now, "expires", "Enter a future expiry.")
                .ThrowIfAny();
            w.Set("queue", new QueueSettings
            {
                Enabled = true, Providers = input.Providers!, Repositories = input.Repositories!, MaxJobs = input.MaxJobs,
                MaxAmount = input.MaxAmount, Concurrency = input.Concurrency, Expires = input.Expires!.Value.ToUniversalTime(),
            });
            w.Audit(null, "owner", "Queue turned on", $"{input.MaxJobs} job(s), {input.MaxAmount:0.##} per window, until {input.Expires:u}");
            return new { enabled = true };
        }));

        api.MapGet("/workflows", async () => new { workflows = await workflows.Allowed() });
        api.MapPost("/workflows/{id}/start", async (string id, WorkflowStart input) => await workflows.Start(id, input));

        // A callback is only a hint: it is verified, then the job is read before anything changes.
        api.MapPost("/callbacks/tutti", async (HttpRequest request) =>
        {
            using var reader = new StreamReader(request.Body);
            var body = await reader.ReadToEndAsync();
            if (!Verify(secrets.CallbackSecret, request.Headers["Tutti-Signature"].ToString(), body, store.Now)) return Results.Unauthorized();
            string? job = null;
            try { job = JsonNode.Parse(body)?["jobId"]?.GetValue<string>(); }
            catch (Exception ex) when (ex is JsonException or InvalidOperationException) { }
            var id = store.Read(w => w.Dispatches.Find(d => d.JobId == job && job != null)?.Id);
            if (id != null) await courier.Read(id, force: true);
            return Results.NoContent();
        });
    }

    public static bool Verify(string secret, string header, string body, DateTimeOffset now)
    {
        var parts = header.Split(',').Select(p => p.Split('=', 2)).Where(p => p.Length == 2).DistinctBy(p => p[0].Trim()).ToDictionary(p => p[0].Trim(), p => p[1]);
        if (secret == "" || !parts.TryGetValue("t", out var time) || !parts.TryGetValue("v1", out var signature) || !long.TryParse(time, out var t))
            return false;
        if (Math.Abs(now.ToUnixTimeSeconds() - t) > 300) return false;
        var mac = Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(time + "." + body)));
        return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(mac), Encoding.ASCII.GetBytes(signature));
    }

    public static string Mask(string body)
    {
        var json = JsonNode.Parse(body == "" ? "{}" : body)!;
        if (json["callback"] is JsonObject callback) callback["secret"] = "(held on the server)";
        else return body;
        return json.ToJsonString();
    }

    public static object View(Dispatch d) => new
    {
        d.Id, d.ItemId, d.AccountId, d.Provider, d.Status, label = Dispatches.Label(d), d.Origin, d.JobId, d.Destination,
        body = Mask(d.Body), d.CreatedAt, d.FirstSentAt, d.RetryAt, d.FinishedAt, d.CancelRequested, d.Settled, d.Agent,
        d.Substituted, d.SubstitutionAcknowledged, d.Summary, d.Waiting, d.WaitingUntil, d.Turns, d.InputTokens, d.OutputTokens,
        d.CostUsd, d.Output, d.Artifacts, d.Error, d.AcceptedAt,
    };
}
