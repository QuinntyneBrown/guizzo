using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Shared;

namespace Guizzo.Features.Workspace;

/// <summary>Opt-in example records, each marked as sample and never sent.</summary>
public static class Sample
{
    public static bool Present(World w) => w.Goals.Any(g => g.Sample) || w.Items.Any(i => i.Sample) || w.Accounts.Any(a => a.Sample);

    public static void Load(World w)
    {
        if (w.Goals.Count + w.Items.Count + w.Accounts.Count != 0) throw new Invalid("sample", "Start with an empty workspace.");
        var goal = w.Add(w.Goals, new Goal
        {
            Id = "sample", Title = "Reliable checkout", Priority = 1, Date = w.Now.AddMonths(3).ToString("yyyy-MM-dd"),
            Metric = "Successful orders", Unit = "percent", Direction = "Increase", Baseline = 90, Target = 99, Status = "Active", Sample = true,
        });
        var milestone = w.Add(w.Milestones, new Milestone
        {
            Id = "sample-milestone", GoalId = goal.Id, Title = "Payment retries are safe", Sample = true,
        });
        var feature = w.Add(w.Features, new Feature { Id = "sample-feature", MilestoneId = milestone.Id, Title = "Retry without double charges", Sample = true });

        var codex = "";
        foreach (var provider in Providers.All)
        {
            var account = CapacityEndpoints.AddAccount(w, provider, "Demo", sample: true);
            foreach (var label in new[] { "short", "weekly" })
            {
                var short_ = label == "short";
                var window = w.Add(w.Windows, new Window
                {
                    Id = $"sample-{provider}-{label}", AccountId = account.Id, Label = label, Unit = "requests",
                    Allowance = provider == "agy" ? null : short_ ? 12 : 40, Reserve = provider == "agy" ? 0 : 2,
                    Zone = "UTC", PeriodStart = w.Now, Reset = w.Now.AddHours(short_ ? 5 : 168), Sample = true,
                });
                // One provider has no figure, to show how unknown capacity reads.
                if (provider != "agy") CapacityEndpoints.Observe(w, window, short_ ? 12 : 40);
            }
            if (provider == "codex") codex = account.Id;
        }

        foreach (var (id, title, size, value) in new[] { ("sample-regression", "Regression", 10, 5), ("sample-unrelated", "Unrelated", 1, 5), ("sample-large", "Too large", 11, 4) })
        {
            var linked = title != "Unrelated";
            w.Add(w.Items, new WorkItem
            {
                Id = id, Title = title, Kind = "test", GoalId = linked ? goal.Id : null, MilestoneId = linked ? milestone.Id : null,
                FeatureId = linked ? feature.Id : null, Contribution = 3, Value = value, Effort = 3, Ready = true, Approved = true, ApprovedAt = w.Now,
                Checks = [new() { Text = "Checkout tests pass" }], Providers = ["codex"],
                Estimates = [new() { Provider = "codex", Unit = "requests", Amount = size }],
                Position = w.Items.Count, Sample = true,
            });
        }
    }

    public static void Remove(World w)
    {
        if (!Present(w)) throw new Invalid("sample", "There is no sample data.");
        foreach (var item in w.Items.Where(i => i.Sample).ToList())
        {
            w.Db.History.RemoveRange(w.Db.History.Where(h => h.ItemId == item.Id));
            w.Remove(w.Items, item);
        }
        foreach (var item in w.Items)
        {
            if (w.Goals.Any(g => g.Sample && g.Id == item.GoalId)) item.GoalId = item.MilestoneId = item.FeatureId = null;
        }
        // Records the owner added under a sample parent are kept.
        foreach (var feature in w.Features.Where(f => f.Sample).ToList()) w.Remove(w.Features, feature);
        foreach (var milestone in w.Milestones.Where(m => m.Sample && !w.Features.Any(f => f.MilestoneId == m.Id)).ToList()) w.Remove(w.Milestones, milestone);
        foreach (var window in w.Windows.Where(x => x.Sample).ToList())
        {
            foreach (var reading in w.Observations.Where(o => o.WindowId == window.Id).ToList()) w.Remove(w.Observations, reading);
            w.Db.Periods.RemoveRange(w.Db.Periods.Where(p => p.WindowId == window.Id));
            w.Remove(w.Windows, window);
        }
        foreach (var account in w.Accounts.Where(a => a.Sample && !w.Windows.Any(x => x.AccountId == a.Id)).ToList()) w.Remove(w.Accounts, account);
        foreach (var goal in w.Goals.Where(g => g.Sample && !w.Milestones.Any(m => m.GoalId == g.Id)).ToList())
        {
            foreach (var check in w.CheckIns.Where(c => c.GoalId == goal.Id).ToList()) w.Remove(w.CheckIns, check);
            w.Remove(w.Goals, goal);
        }
    }
}
