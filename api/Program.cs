using Microsoft.Data.Sqlite;
using System.Text.Json;
using System.Net;

var path = Environment.GetEnvironmentVariable("GUIZZO_DB");
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    WebRootPath = Path.GetFullPath("web/dist/web/browser")
});
builder.WebHost.ConfigureKestrel(k =>
{
    k.Limits.MaxRequestBodySize = 1024 * 1024;
    k.Listen(IPAddress.Loopback, path == null ? 5168 : 0);
});
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow);
builder.Services.AddProblemDetails();
Action refresh = () => { };
builder.Services.AddHostedService(_ => new PlannerWorker(() => refresh()));
var app = builder.Build();
using var db = new SqliteConnection(new SqliteConnectionStringBuilder
{
    DataSource = path ?? "guizzo.db",
    ForeignKeys = true
}.ToString());
db.Open();
var port = 0;
var fixture = path != null && int.TryParse(Environment.GetEnvironmentVariable("GUIZZO_FIXTURE"), out port) && port is > 0 and < 65536;
using var client = Tutti.Open(fixture, port, path != null);
var manual = client != null && (fixture || Environment.GetEnvironmentVariable("GUIZZO_ENABLE_LOCAL_DISPATCH") == "1");
var destination = manual ? new Uri(client!.BaseAddress!, "api/jobs").AbsoluteUri : "Offline · no destination";
TimeProvider clock = fixture && DateTimeOffset.TryParse(Environment.GetEnvironmentVariable("GUIZZO_TIME"), out var instant) ? new FixtureClock(instant) : TimeProvider.System;
SqliteCommand Sql(string text, params object[] values)
{
    var cmd = db.CreateCommand();
    cmd.CommandText = text;
    for (int i = 0; i < values.Length; i++) cmd.Parameters.AddWithValue("$" + i, values[i]);
    return cmd;
}
if ((long)Sql("PRAGMA user_version").ExecuteScalar()! > 6)
{
    Console.WriteLine("This database is newer than this version of Guizzo. Upgrade Guizzo before opening it.");
    Environment.ExitCode = 1;
    return;
}
using (var migration = db.BeginTransaction())
{
    try
    {
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 0)
            Sql("""
        CREATE TABLE goals(id TEXT PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE checks(id INTEGER PRIMARY KEY, goal TEXT REFERENCES goals(id), data TEXT NOT NULL);
        CREATE TABLE workspace(revision INTEGER NOT NULL);
        INSERT INTO workspace VALUES(0);
        PRAGMA user_version=1;
        """).ExecuteNonQuery();
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 1)
            Sql("CREATE TABLE items(id TEXT PRIMARY KEY,data TEXT NOT NULL); CREATE TABLE windows(id TEXT PRIMARY KEY,data TEXT NOT NULL); PRAGMA user_version=2").ExecuteNonQuery();
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 2)
            Sql("CREATE TABLE jobs(id TEXT PRIMARY KEY,data TEXT NOT NULL); PRAGMA user_version=3").ExecuteNonQuery();
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 3)
            Sql("CREATE TABLE observations(id INTEGER PRIMARY KEY,data TEXT NOT NULL); INSERT INTO observations(data) SELECT data FROM windows; PRAGMA user_version=4").ExecuteNonQuery();
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 4)
            Sql("CREATE TABLE settlements(id TEXT PRIMARY KEY,data TEXT NOT NULL); PRAGMA user_version=5").ExecuteNonQuery();
        if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 5)
            Sql("CREATE TABLE edits(id INTEGER PRIMARY KEY,item TEXT REFERENCES items(id),data TEXT NOT NULL); PRAGMA user_version=6").ExecuteNonQuery();
        migration.Commit();
    }
    catch (SqliteException ex)
    {
        Console.WriteLine("Migration failed. No changes applied. " + ex.Message);
        Environment.ExitCode = 1;
        return;
    }
}
app.UseExceptionHandler(handler => handler.Run(ctx => Results.Problem(statusCode: 500,
    title: "Could not complete the request", detail: "Reference " + ctx.TraceIdentifier).ExecuteAsync(ctx)));
app.UseStatusCodePages();
app.Use(async (ctx, next) =>
{
    var req = ctx.Request;
    if (req.Host.Host != "127.0.0.1" || (req.Method != "GET" &&
       (req.Headers.Origin.ToString() != "http://" + req.Host || !req.HasJsonContentType())))
    {
        ctx.Response.StatusCode = 403;
        return;
    }
    ctx.Response.Headers.ContentSecurityPolicy = "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
List<T> Read<T>(string table)
{
    using var rows = Sql($"SELECT data FROM {table} ORDER BY rowid").ExecuteReader();
    var result = new List<T>();
    while (rows.Read()) result.Add(JsonSerializer.Deserialize<T>(rows.GetString(0))!);
    return result;
}
long Revision() => (long)Sql("SELECT revision FROM workspace").ExecuteScalar()!;
List<Decision> plan = [];
DateTimeOffset due = DateTimeOffset.MinValue;
List<Window> Current(DateTimeOffset now)
{
    var costs = Read<Settlement>("settlements");
    return Read<Window>("windows").Select(raw =>
    {
        var w = raw.At(now);
        var spent = costs.Where(c => c.Window == w.Id && c.Period == w.Reset && c.Reading == raw.Reading).Sum(c => c.Amount);
        return spent == 0 ? w : w with { Remaining = w.Remaining - spent, Source = "estimate" };
    }).ToList();
}
void Replan()
{
    var now = clock.GetUtcNow();
    var windows = Current(now);
    plan = Planning.Build(Read<Goal>("goals"), Read<Item>("items"), windows, now, Read<Dispatch>("jobs"));
    due = windows.Where(w => w.Reset > now).Select(w => w.Reset)
        .Concat(windows.Where(w => w.Status(now) == "Current").Select(w => w.Observed!.Value.AddHours(w.FreshHours)))
        .Concat(plan.Where(d => d.Item.Until > now).Select(d => d.Item.Until!.Value)).DefaultIfEmpty(DateTimeOffset.MaxValue).Min();
}
refresh = () => { lock (db) if (clock.GetUtcNow() >= due) Replan(); };
object Snapshot()
{
    refresh();
    var now = clock.GetUtcNow();
    var windows = Current(now);
    var jobs = Read<Dispatch>("jobs");
    return new
    {
        now,
        revision = Revision(),
        goals = Read<Goal>("goals"),
        checks = Read<Check>("checks"),
        windows,
        plan,
        previews = plan.Where(d => d.Reason == "Scheduled" && !Sample()).Select(d => Preview.Create(d.Item, windows, destination)).ToList(),
        configured = client != null,
        manual,
        fixture,
        jobs,
        sample = Sample(),
        settlements = Read<Settlement>("settlements"),
        history = Read<Window>("observations"),
        capacity = windows.Select(w => w.Summary(now, windows, plan, jobs)).ToArray()
    };
}
app.MapPost("/api/simulate/{version:long}", IResult (long version, Simulation input) =>
{
    lock (db)
    {
        if (version != Revision()) return Results.Conflict("Workspace changed");
        var now = clock.GetUtcNow();
        var windows = Current(now);
        var index = windows.FindIndex(w => w.Id == input.Id);
        if (index < 0 || input.Reserve < 0 || input.Reserve > windows[index].Allowance) return Results.BadRequest("Check window and reserve");
        windows[index] = windows[index] with { Reserve = input.Reserve };
        if (!input.Apply) return Results.Ok(Planning.Build(Read<Goal>("goals"), Read<Item>("items"), windows, now, Read<Dispatch>("jobs")));
        return Write(version, () =>
        {
            if (Sample()) return "Sample settings are read only";
            var old = Read<Window>("windows").Single(w => w.Id == input.Id);
            Store("windows", old.Id, old with { Reserve = input.Reserve });
            return null;
        });
    }
});
app.MapGet("/api", () => { lock (db) return Snapshot(); });
IResult Write(long version, Func<string?> change)
{
    lock (db)
    {
        using var tx = db.BeginTransaction();
        if (Revision() != version) return Results.Conflict("Workspace changed. Reload and review your edits.");
        if (change() is string error) return Results.BadRequest(error);
        Sql("UPDATE workspace SET revision=revision+1").ExecuteNonQuery();
        tx.Commit();
        Replan();
        return Results.Ok(Snapshot());
    }
}
app.MapPost("/api/goals/{version:long}", (long version, Goal g) => Write(version, () =>
{
    var errors = new List<string>();
    if (string.IsNullOrWhiteSpace(g.Title)) errors.Add("Title");
    if (g.Priority is < 1 or > 5) errors.Add("Priority");
    if (!DateOnly.TryParseExact(g.Date, "yyyy-MM-dd", out _)) errors.Add("Target date");
    if (string.IsNullOrWhiteSpace(g.Metric) || string.IsNullOrWhiteSpace(g.Unit)) errors.Add("Metric and unit");
    if (g.Direction is not ("Increase" or "Decrease") || g.Target == g.Baseline ||
        (g.Target > g.Baseline) != (g.Direction == "Increase")) errors.Add("Target and direction");
    if (errors.Count > 0) return "Check " + string.Join(", ", errors);
    if (Sample() && string.IsNullOrEmpty(g.Id)) return "Remove the sample first.";
    if (string.IsNullOrEmpty(g.Id)) g = g with { Id = Guid.NewGuid().ToString(), Status = "Active" };
    else if (g.Status is not ("Active" or "Paused" or "Archived") ||
        !Read<Goal>("goals").Any(x => x.Id == g.Id && x.Status != "Archived")) return "Invalid goal";
    Sql("INSERT INTO goals VALUES($0,$1) ON CONFLICT(id) DO UPDATE SET data=excluded.data", g.Id, JsonSerializer.Serialize(g)).ExecuteNonQuery();
    return null;
}));
app.MapPost("/api/checks/{version:long}", (long version, Check c) => Write(version, () =>
{
    if (!Read<Goal>("goals").Any(x => x.Id == c.Goal && x.Status != "Archived")) return "Invalid goal";
    Sql("INSERT INTO checks(goal,data) VALUES($0,$1)", c.Goal, JsonSerializer.Serialize(c with { Time = clock.GetUtcNow() })).ExecuteNonQuery();
    return null;
}));
void Store<T>(string table, string id, T value) =>
    Sql($"INSERT INTO {table} VALUES($0,$1) ON CONFLICT(id) DO UPDATE SET data=excluded.data", id, JsonSerializer.Serialize(value)).ExecuteNonQuery();
bool Sample() => Read<Goal>("goals").Any(g => g.Id == "sample");
app.MapPost("/api/sample/{version:long}", (long version) => Write(version, () =>
{
    if (Read<Goal>("goals").Count + Read<Item>("items").Count + Read<Window>("windows").Count != 0) return "Start with an empty workspace.";
    Store("goals", "sample", new Goal("sample", "Reliable checkout", 1, "2030-03-04", "Successful orders", "percent", "Increase", 90, 99, "Active"));
    foreach (var provider in new[] { "codex", "claude", "agy", "copilot" })
        foreach (var label in new[] { "short", "weekly" })
        {
            var id = provider + label;
            Store("windows", id, new Window(id, provider, "Demo", label, provider == "agy" ? null : label == "short" ? 12 : 40, 2,
                clock.GetUtcNow().AddHours(label == "short" ? 5 : 168), true, Observed: clock.GetUtcNow()));
        }
    foreach (var (name, size) in new[] { ("Regression", 10), ("Unrelated", 1), ("Too large", 11) })
        Store("items", name, new Item(name, name, size == 1 ? "" : "sample", "codexshort", 3, size == 1 ? 5 : 4, 3, size, "", "Checkout tests pass", true, true));
    return null;
}));
app.MapPost("/api/remove/{version:long}", (long version) => Write(version, () =>
{
    if (!Sample()) return "No sample";
    Sql("DELETE FROM checks WHERE goal='sample'; DELETE FROM goals WHERE id='sample'; DELETE FROM observations; DELETE FROM windows; DELETE FROM items").ExecuteNonQuery();
    return null;
}));
app.MapPost("/api/windows/{version:long}", (long version, Window w) => Write(version, () =>
{
    if (Sample()) return "Remove the sample first.";
    if (w.Provider is not ("claude" or "codex" or "agy" or "copilot") || string.IsNullOrWhiteSpace(w.Account) ||
        string.IsNullOrWhiteSpace(w.Label) || w.Remaining < 0 || w.Reserve < 0 || w.Reset <= clock.GetUtcNow()) return "Check account, window, quantities and future reset.";
    if (w.FreshHours is < 1 or > 8760 || w.RenewHours is < 0 or > 8760 || w.Allowance < 0 || w.Reserve > w.Allowance ||
       w.Remaining > w.Allowance || (w.RenewHours > 0 && w.Allowance == null)) return "Check allowance, reserve, renewal and freshness.";
    if (string.IsNullOrEmpty(w.Zone) || !TimeZoneInfo.TryFindSystemTimeZoneById(w.Zone, out _)) return "Unknown time zone";
    var old = Read<Window>("windows").Find(x => x.Account == w.Account && x.Provider == w.Provider && x.Label == w.Label);
    w = w with { Id = old?.Id ?? Guid.NewGuid().ToString(), Observed = clock.GetUtcNow(), Source = "manual", Reading = Guid.NewGuid().ToString(), Reset = w.Reset.ToUniversalTime() };
    Sql("INSERT INTO observations(data) VALUES($0)", JsonSerializer.Serialize(w)).ExecuteNonQuery();
    Store("windows", w.Id, w);
    return null;
}));
app.MapPost("/api/items/{version:long}", (long version, Item i) => Write(version, () =>
{
    if (Sample()) return "Remove the sample first.";
    if (string.IsNullOrWhiteSpace(i.Title)) return "Enter a work title.";
    i = i with { Dependency = i.Dependency ?? "", Goal = i.Goal ?? "", Window = i.Window ?? "" };
    if (i.Estimate < 0 || i.Title.Length > 200) return "Check title length and estimate";
    var all = Read<Item>("items");
    if (Read<Dispatch>("jobs").Any(j => j.Id == i.Id)) return "Job already started";
    var old = all.Find(x => x.Id == i.Id);
    var next = i.Dependency ?? "";
    var chain = new List<string> { i.Title };
    while (next != "")
    {
        if (next == i.Id) return "Cycle: " + string.Join(" → ", chain.Append(i.Title));
        var dep = all.Find(x => x.Id == next);
        if (dep == null) return "Unknown dependency";
        chain.Add(dep.Title);
        next = dep.Dependency ?? "";
    }
    if (i.Ready && (i.Contribution is < 1 or > 3 || i.Value is < 1 or > 5 || i.Effort is not (1 or 2 or 3 or 5 or 8)
        || string.IsNullOrWhiteSpace(i.Acceptance))) return "Ready needs contribution, value, effort and acceptance checks.";
    if (i.Horizon is not ("Next" or "Later" or "Now")) return "Invalid horizon";
    if (!string.IsNullOrEmpty(i.Repository) && (!Uri.TryCreate(i.Repository, UriKind.Absolute, out var uri)
       || uri.Scheme != "https" || uri.UserInfo != "" || uri.Query != "" || string.IsNullOrWhiteSpace(i.Ref)))
        return "Enter a credential-free HTTPS repository and ref";
    if (old == null) i = i with { Id = Guid.NewGuid().ToString(), Position = all.Count };
    else i = i with { Position = old.Position };
    i = i with { Now = i.Horizon == "Now" };
    if (old != null && (i with { Approved = old.Approved }) != old) i = i with { Declined = false, Until = null };
    if (old == null || !i.Ready || (i with { Approved = old.Approved }) != old) i = i with { Approved = false };
    Store("items", i.Id, i);
    Sql("INSERT INTO edits(item,data) VALUES($0,$1)", i.Id, JsonSerializer.Serialize(i)).ExecuteNonQuery();
    return null;
}));

app.MapPost("/api/move/{version:long}", (long version, Move move) => Write(version, () =>
{
    var list = Read<Item>("items").OrderBy(i => i.Position).ToList();
    var item = list.Find(i => i.Id == move.Id);
    if (Sample() || item == null || move.Before == move.Id || !list.Any(i => i.Id == move.Before)) return "Choose two work items";
    list.Remove(item);
    list.Insert(list.FindIndex(i => i.Id == move.Before), item);
    for (int index = 0; index < list.Count; index++) Store("items", list[index].Id, list[index] with { Position = index });
    return null;
}));
app.MapPost("/api/override/{version:long}", (long version, OverrideRequest input) => Write(version, () =>
{
    var items = Read<Item>("items");
    var item = items.Find(i => i.Id == input.Id);
    if (Sample() || item == null || Read<Dispatch>("jobs").Any(j => j.Id == input.Id)) return "Select backlog work";
    if (input.Mode is not ("pin" or "defer" or "decline" or "restore")) return "Unknown action";
    if (input.Mode == "defer" && !(input.Until > clock.GetUtcNow())) return "Choose a future time";
    if (input.Mode == "pin")
        foreach (var other in items.Where(i => i.Pin)) Store("items", other.Id, other with { Pin = false });
    Store("items", item.Id, item with
    {
        Pin = input.Mode == "pin",
        Declined = input.Mode == "decline",
        Until = input.Mode == "defer" ? input.Until : null
    });
    return null;
}));
app.MapPost("/api/commit/{version:long}", (long version, Command input) => Write(version, () =>
{
    var item = Read<Item>("items").Find(i => i.Id == input.Id);
    if (Sample() || item == null || Read<Dispatch>("jobs").Any(j => j.Id == input.Id)) return "Select backlog work";
    Store("items", item.Id, item with { Now = true, Horizon = "Now" });
    return null;
}));
app.MapPost("/api/identity", () => Tutti.Identify(client));
if (manual && client != null)
{
    app.MapPost("/api/dispatch/{version:long}", async (long version, SendRequest input) =>
    {
        Dispatch? attempt = null;
        var response = Write(version, () =>
        {
            if (Sample()) return "Sample dispatch disabled";
            attempt = Read<Dispatch>("jobs").Find(j => j.Id == input.Id);
            if (attempt != null)
            {
                if (!fixture && attempt.Status == "Pending")
                {
                    attempt = null;
                    return "Check the original job in Tutti before retrying.";
                }
                return null;
            }
            Replan();
            var item = plan.Find(d => d.Item.Id == input.Id && d.Reason == "Scheduled")?.Item;
            if (item == null) return "Review eligibility";
            var windows = Current(clock.GetUtcNow());
            var target = windows.Single(w => w.Id == item.Window);
            var ids = windows.Where(w => w.Provider == target.Provider && w.Account == target.Account).Select(w => w.Id).ToArray();
            var body = Preview.Create(item, windows, destination).Body;
            if (!fixture)
            {
                if (input.Body != body || input.Destination != destination) return "Review the exact request again";
                if (Read<Dispatch>("jobs").Any(j => j.Status is "Running" or "Pending" or "Queued" or "Blocked")) return "Finish the open job first.";
                if (target.Provider != Environment.GetEnvironmentVariable("GUIZZO_ALLOWED_PROVIDER") ||
                    target.Account != Environment.GetEnvironmentVariable("GUIZZO_ALLOWED_ACCOUNT") ||
                    string.IsNullOrEmpty(item.Repository) || item.Repository != Environment.GetEnvironmentVariable("GUIZZO_ALLOWED_REPOSITORY") ||
                    string.IsNullOrEmpty(item.Ref) || item.Ref != Environment.GetEnvironmentVariable("GUIZZO_ALLOWED_REF")) return "Check the allowed provider, account, repository and ref.";
            }
            attempt = new(input.Id, Guid.NewGuid().ToString(), body, "Pending", ids, clock.GetUtcNow(), Destination: destination, Periods: windows.Where(w => ids.Contains(w.Id)).ToArray());
            Store("jobs", input.Id, attempt);
            return null;
        });
        if (attempt is not { Status: "Pending" } || clock.GetUtcNow() - attempt.Started >= TimeSpan.FromHours(23)) return response;
        using var req = new HttpRequestMessage(HttpMethod.Post, "api/jobs");
        req.Headers.Add("Idempotency-Key", attempt.Key);
        req.Content = new StringContent(attempt.Body, System.Text.Encoding.UTF8, "application/json");
        try
        {
            using var reply = await client.SendAsync(req);
            if (!reply.IsSuccessStatusCode) return response;
            var job = await reply.Content.ReadFromJsonAsync<Receipt>();
            if (job == null || string.IsNullOrWhiteSpace(job.JobId) || job.Status is not ("Queued" or "Running" or "Blocked")) return response;
            lock (db) return Write(Revision(), () =>
            {
                if (Read<Dispatch>("jobs").Single(j => j.Id == input.Id).Status == "Pending")
                    Store("jobs", input.Id, attempt with { Status = job.Status, JobId = job.JobId });
                return null;
            });
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException) { return response; }
    });
    app.MapPost("/api/result/{version:long}", async Task<IResult> (long version, Command input) =>
    {
        Dispatch? job;
        lock (db)
        {
            if (version != Revision()) return Results.Conflict("Review newer changes");
            job = Read<Dispatch>("jobs").Find(j => j.Id == input.Id);
            if (job?.JobId == null || job.Destination != destination || !Guid.TryParse(job.JobId, out _)) return Results.BadRequest("Check the original job connection.");
            if (job.Status is not ("Running" or "Queued" or "Blocked")) return Results.Ok(Snapshot());
        }
        JobRead? result;
        try
        {
            using var response = await client.GetAsync("api/jobs/" + job.JobId);
            if (!response.IsSuccessStatusCode) return Results.BadRequest("Job status unknown. Reservation retained. Check Tutti.");
            result = await response.Content.ReadFromJsonAsync<JobRead>();
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException)
        {
            return Results.BadRequest("Check Tutti and refresh. Reservation retained.");
        }
        if (result == null || result.JobId != job.JobId || result.Status is not ("Running" or "Queued" or "Blocked" or "Succeeded" or "Failed" or "Cancelled"))
            return Results.BadRequest("Unrecognized job response. Reservation retained.");
        return Write(version, () =>
        {
            var item = Read<Item>("items").Single(i => i.Id == job.Id);
            if (job.Periods == null) return "Original periods unavailable";
            var status = result.Status;
            if (status is "Succeeded" or "Failed" or "Cancelled")
            {
                foreach (var w in job.Periods)
                    Store("settlements", job.Key + ":" + w.Id, new Settlement(job.Key, w.Id, w.Reset, w.Reading, item.Estimate));
                if (status == "Succeeded") status = "Awaiting review";
            }
            Store("jobs", job.Id, job with { Status = status, Agent = result.Run?.Agent, Summary = result.Result?.Summary, Waiting = result.Waiting?.Reason });
            return null;
        });
    });
    app.MapPost("/api/accept/{version:long}", (long version, Command input) => Write(version, () =>
    {
        var job = Read<Dispatch>("jobs").Find(j => j.Id == input.Id);
        if (job?.Status != "Awaiting review") return "No evidence";
        var item = Read<Item>("items").Single(i => i.Id == job.Id);
        var aligned = item.Contribution > 0 && Read<Goal>("goals").Any(g => g.Id == item.Goal && g.Status == "Active");
        Store("jobs", job.Id, job with { Status = "Closed", Accepted = clock.GetUtcNow(), Goal = item.Goal, Effort = item.Effort, Aligned = aligned });
        return null;
    }));
    app.Run();
}
else app.Run();

record Goal(string Id, string Title, int Priority, string Date, string Metric, string Unit, string Direction, decimal Baseline, decimal Target, string Status);
record Check(string Goal, decimal Value, string? Note, DateTimeOffset Time = default);
record Simulation(string Id, int Reserve, bool Apply);
record Preview(string Id, string Body, string Destination, string Provider, string Account, string[] Labels)
{
    static string Title(Item i) => $"[gz-{i.Id}] {i.Title}";
    static string Prompt(Item i) => $"Dispatch gz-{i.Id}. {i.Acceptance}";
    public static bool Fits(Item i, List<Window> windows) =>
        Title(i).Length <= 200 && Prompt(i).Length <= 65536 &&
        System.Text.Encoding.UTF8.GetByteCount(Create(i, windows, "").Body) <= 128 * 1024;

    public static Preview Create(Item i, List<Window> windows, string destination)
    {
        var account = windows.Single(w => w.Id == i.Window);
        var labels = windows.Where(w => w.Provider == account.Provider && w.Account == account.Account).Select(w => w.Label).ToArray();
        var body = JsonSerializer.Serialize(new
        {
            kind = "test",
            title = Title(i),
            prompt = Prompt(i),
            repository = string.IsNullOrEmpty(i.Repository) ? null : new { url = i.Repository, @ref = i.Ref },
            requiredCapabilities = new[] { "agent:" + account.Provider },
            localOnly = true,
            maxAttempts = 1,
            timeLimitSeconds = 1800,
            pushBranch = false
        }, new JsonSerializerOptions { DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull });
        return new(i.Id, body, destination, account.Provider, account.Account, labels);
    }
}
