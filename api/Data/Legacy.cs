using System.Text.Json;
using Microsoft.Data.Sqlite;

namespace Guizzo.Data;

/// <summary>Reads the JSON tables of schema versions 1 to 6 and writes them as relational records.</summary>
class Legacy
{
    record OldGoal(string Id, string Title, int Priority, string Date, string Metric, string Unit, string Direction, decimal Baseline, decimal Target, string Status);
    record OldCheck(string Goal, decimal Value, string? Note, DateTimeOffset Time);
    record OldItem(string Id, string Title, string? Goal, string? Window, int Contribution, int Value, int Effort, int Estimate, string? Dependency,
        string? Acceptance, bool Approved, bool Ready, bool Pin = false, string? Deadline = null, bool Now = false, bool Declined = false,
        DateTimeOffset? Until = null, string? Milestone = null, string? Feature = null, string? Project = null, string? Repository = null,
        string? Ref = null, string? Horizon = null, int Position = 0);
    record OldWindow(string Id, string Provider, string Account, string Label, int? Remaining, int Reserve, DateTimeOffset Reset, bool SignedIn,
        int? Allowance = null, int RenewHours = 0, DateTimeOffset? Observed = null, string Source = "manual", int FreshHours = 24, string Zone = "UTC", string? Reading = null);
    record OldJob(string Id, string Key, string Body, string Status, string[] Windows, DateTimeOffset Started, string? JobId = null,
        DateTimeOffset? Accepted = null, OldWindow[]? Periods = null, string? Goal = null, int? Effort = null, bool? Aligned = null,
        string? Destination = null, string? Agent = null, string? Summary = null, string? Waiting = null);
    record OldSettlement(string Dispatch, string Window, DateTimeOffset Period, string? Reading, int Amount, bool Confirmed);

    List<OldGoal> goals = [];
    List<OldCheck> checks = [];
    List<OldItem> items = [];
    List<OldWindow> windows = [];
    List<OldJob> jobs = [];
    List<OldWindow> observations = [];
    List<OldSettlement> settlements = [];
    List<OldItem> edits = [];
    long revision;

    public static Legacy Read(string path, int version)
    {
        using var db = new SqliteConnection(Upgrade.ConnectionString(path));
        db.Open();
        List<T> Rows<T>(string table, int since)
        {
            var result = new List<T>();
            if (version < since) return result;
            using var command = db.CreateCommand();
            command.CommandText = $"SELECT data FROM {table} ORDER BY rowid";
            using var rows = command.ExecuteReader();
            while (rows.Read()) result.Add(JsonSerializer.Deserialize<T>(rows.GetString(0))!);
            return result;
        }
        var old = new Legacy
        {
            goals = Rows<OldGoal>("goals", 1),
            checks = Rows<OldCheck>("checks", 1),
            items = Rows<OldItem>("items", 2),
            windows = Rows<OldWindow>("windows", 2),
            jobs = Rows<OldJob>("jobs", 3),
            observations = Rows<OldWindow>("observations", 4),
            settlements = Rows<OldSettlement>("settlements", 5),
            edits = Rows<OldItem>("edits", 6),
        };
        using (var command = db.CreateCommand())
        {
            command.CommandText = "SELECT revision FROM workspace";
            old.revision = (long)command.ExecuteScalar()!;
            command.CommandText = "PRAGMA foreign_keys=OFF; DROP TABLE IF EXISTS edits; DROP TABLE IF EXISTS settlements; DROP TABLE IF EXISTS observations;" +
                "DROP TABLE IF EXISTS jobs; DROP TABLE IF EXISTS items; DROP TABLE IF EXISTS windows; DROP TABLE checks; DROP TABLE goals; DROP TABLE workspace;";
            command.ExecuteNonQuery();
        }
        return old;
    }

    public void Import(GuizzoDb db)
    {
        var sample = goals.Any(g => g.Id == "sample");
        foreach (var g in goals)
            db.Goals.Add(new()
            {
                Id = g.Id, Title = g.Title, Priority = g.Priority, Date = g.Date, Metric = g.Metric, Unit = g.Unit,
                Direction = g.Direction, Baseline = g.Baseline, Target = g.Target, Status = g.Status, Version = 1, Sample = sample,
            });
        foreach (var c in checks) db.CheckIns.Add(new() { GoalId = c.Goal, Value = c.Value, Note = c.Note, Time = c.Time });

        var accounts = new Dictionary<(string, string), Account>();
        foreach (var w in windows)
        {
            if (!accounts.TryGetValue((w.Provider, w.Account), out var account))
            {
                account = new() { Id = Guid.NewGuid().ToString(), Provider = w.Provider, Label = w.Account, Sample = sample };
                accounts[(w.Provider, w.Account)] = account;
                db.Accounts.Add(account);
            }
            if (w.SignedIn && !accounts.Values.Any(a => a != account && a.Provider == w.Provider && a.Confirmed)) account.Confirmed = true;
            var start = w.RenewHours > 0 ? w.Reset.AddHours(-w.RenewHours) : w.Observed ?? w.Reset.AddDays(-7);
            db.Windows.Add(new()
            {
                Id = w.Id, AccountId = account.Id, Label = w.Label, Allowance = w.Allowance, Reserve = w.Reserve, Zone = w.Zone,
                RenewHours = w.RenewHours, PeriodStart = start, Reset = w.Reset, Version = 1, Sample = sample,
            });
            var readings = observations.Where(o => o.Id == w.Id).ToList();
            if (readings.Count == 0 && w.Observed != null) readings.Add(w);
            foreach (var o in readings)
                db.Observations.Add(new()
                {
                    WindowId = w.Id, PeriodStart = o.Reset == w.Reset ? start : start.AddDays(-1), Amount = o.Remaining,
                    Source = o.Source, At = o.Observed ?? start, Reset = o.Reset, Zone = o.Zone,
                });
        }

        var milestones = new Dictionary<(string, string), Milestone>();
        var features = new Dictionary<(string, string), Feature>();
        foreach (var i in items)
        {
            var account = windows.Find(w => w.Id == i.Window);
            var goal = goals.Any(g => g.Id == i.Goal) ? i.Goal : null;
            Milestone? milestone = null;
            Feature? feature = null;
            if (goal != null && !string.IsNullOrWhiteSpace(i.Milestone))
            {
                if (!milestones.TryGetValue((goal, i.Milestone), out milestone))
                    db.Milestones.Add(milestone = milestones[(goal, i.Milestone)] = new()
                    { Id = Guid.NewGuid().ToString(), GoalId = goal, Title = i.Milestone, Version = 1 });
                if (!string.IsNullOrWhiteSpace(i.Feature) && !features.TryGetValue((milestone.Id, i.Feature), out feature))
                    db.Features.Add(feature = features[(milestone.Id, i.Feature)] = new()
                    { Id = Guid.NewGuid().ToString(), MilestoneId = milestone.Id, Title = i.Feature, Version = 1 });
                else if (!string.IsNullOrWhiteSpace(i.Feature)) feature = features[(milestone.Id, i.Feature)];
            }
            else if (!string.IsNullOrWhiteSpace(i.Milestone + i.Feature))
                db.History.Add(new() { ItemId = i.Id, At = DateTimeOffset.UnixEpoch, Text = $"Earlier milestone '{i.Milestone}' feature '{i.Feature}'" });
            db.WorkItems.Add(new()
            {
                Id = i.Id, Title = i.Title, GoalId = goal, MilestoneId = milestone?.Id, FeatureId = feature?.Id,
                Contribution = i.Contribution > 0 || goal != null ? i.Contribution : null,
                Value = i.Value > 0 ? i.Value : null, Effort = i.Effort > 0 ? i.Effort : null,
                Ready = i.Ready, Approved = i.Approved,
                Checks = string.IsNullOrWhiteSpace(i.Acceptance) ? [] : [new() { Text = i.Acceptance }],
                Dependencies = string.IsNullOrEmpty(i.Dependency) ? [] : [i.Dependency],
                Providers = account == null ? [] : [account.Provider],
                Estimates = account == null || i.Estimate <= 0 ? [] : [new() { Provider = account.Provider, Amount = i.Estimate }],
                Project = i.Project ?? "", Repository = i.Repository ?? "", Ref = i.Ref ?? "",
                Pinned = i.Pin, Declined = i.Declined, DeferUntil = i.Until, Due = string.IsNullOrEmpty(i.Deadline) ? null : i.Deadline,
                Horizon = i.Now ? "Now" : i.Horizon ?? "Next", Position = i.Position, Version = 1, Sample = sample,
            });
        }
        foreach (var e in edits) db.History.Add(new() { ItemId = e.Id, At = DateTimeOffset.UnixEpoch, Text = "Saved '" + e.Title + "'" });

        foreach (var j in jobs)
        {
            var item = items.Find(i => i.Id == j.Id);
            var window = windows.Find(w => j.Windows.Contains(w.Id));
            var status = j.Status switch { "Awaiting review" => "succeeded", _ => j.Status.ToLowerInvariant() };
            var open = status is "pending" or "running" or "queued" or "blocked";
            var amount = item?.Estimate ?? 0;
            db.Dispatches.Add(new()
            {
                Id = j.Key, ItemId = j.Id, AccountId = window == null ? "" : accounts[(window.Provider, window.Account)].Id,
                Provider = window?.Provider ?? "", Key = j.Key, Body = j.Body, Destination = j.Destination ?? "", Status = status,
                JobId = j.JobId, CreatedAt = j.Started, FirstSentAt = j.Started, Settled = !open, Agent = j.Agent, Summary = j.Summary,
                Waiting = j.Waiting, AcceptedAt = j.Accepted, AcceptedGoalId = j.Goal, AcceptedEffort = j.Effort, Aligned = j.Aligned,
            });
            foreach (var id in j.Windows)
            {
                var period = j.Periods?.FirstOrDefault(p => p.Id == id);
                var current = windows.Find(w => w.Id == id);
                if (current == null) continue;
                var start = db.Windows.Local.Single(w => w.Id == id).PeriodStart;
                if (period != null && period.Reset != current.Reset) start = start.AddDays(-1);
                db.Reservations.Add(new() { DispatchId = j.Key, WindowId = id, PeriodStart = start, Amount = amount, Released = !open });
            }
        }
        db.SaveChanges();
        foreach (var s in settlements)
        {
            var current = windows.Find(w => w.Id == s.Window);
            if (current == null) continue;
            var start = db.Windows.Local.Single(w => w.Id == s.Window).PeriodStart;
            var same = s.Period == current.Reset;
            var reading = db.Observations.Local.Where(o => o.WindowId == s.Window && o.PeriodStart == start).OrderBy(o => o.At).LastOrDefault();
            db.Usages.Add(new()
            {
                DispatchId = s.Dispatch, WindowId = s.Window, PeriodStart = same ? start : start.AddDays(-1), Amount = s.Amount,
                Confirmed = s.Confirmed, At = current.Observed ?? start,
                ObservationId = same && s.Reading == current.Reading ? reading?.Id ?? 0 : 0,
            });
        }
        db.Settings.Add(new() { Name = "revision", Value = revision.ToString() });
        db.SaveChanges();
    }
}
