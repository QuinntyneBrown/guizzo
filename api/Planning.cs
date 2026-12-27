record Item(string Id, string Title, string Goal, string Window, int Contribution, int Value, int Effort,
    int Estimate, string Dependency, string Acceptance, bool Approved, bool Ready, bool Pin = false, string? Deadline = null, bool Now = false,
    bool Declined = false, DateTimeOffset? Until = null, string Milestone = "", string Feature = "", string Project = "",
    string Repository = "", string Ref = "", string Horizon = "Next", int Position = 0);
record Move(string Id, string Before);
record OverrideRequest(string Id, string Mode, DateTimeOffset? Until);
record Decision(Item Item, string Reason);
static class Planning
{
    public static List<Decision> Build(List<Goal> goals, List<Item> items, List<Window> windows, DateTimeOffset now, List<Dispatch> jobs)
    {
        var room = windows.ToDictionary(w => w.Id, w => w.Status(now) is "Stale" or "Unknown" ? null : w.Remaining - w.Reserve);
        foreach (var job in jobs.Where(j => j.Status is "Running" or "Pending" or "Queued" or "Blocked"))
            foreach (var id in job.Windows) room[id] -= items.Single(i => i.Id == job.Id).Estimate;
        var result = new List<Decision>();
        Goal? Target(Item i) => goals.Find(g => g.Id == i.Goal && g.Status == "Active");
        Window[] Applicable(Item i)
        {
            var account = windows.Find(w => w.Id == i.Window);
            return windows.Where(w => w.Account == account?.Account && w.Provider == account?.Provider)
                .OrderBy(w => w.Reset).ThenBy(w => w.Id, StringComparer.Ordinal).ToArray();
        }
        foreach (var item in items.OrderByDescending(i => i.Pin).ThenBy(i => Target(i)?.Priority ?? 6)
            .ThenByDescending(i => i.Contribution * i.Value).ThenBy(i => string.IsNullOrEmpty(i.Deadline) ? "9999-12-31" : i.Deadline, StringComparer.Ordinal)
            .ThenBy(i => Applicable(i).FirstOrDefault()?.Reset).ThenByDescending(i => i.Estimate)
            .ThenBy(i => i.Id, StringComparer.Ordinal))
        {
            var limits = Applicable(item);
            string reason;
            if (jobs.Find(j => j.Id == item.Id) is Dispatch job) reason = job.Status;
            else if (item.Declined) reason = "Declined";
            else if (item.Until > now) reason = "Deferred until " + item.Until.Value.ToString("u");
            else if (Target(item) == null || item.Contribution <= 0) reason = "1. No active goal or contribution";
            else if (item.Dependency != "" && !jobs.Any(j => j.Id == item.Dependency && j.Status == "Closed")) reason = "2. Waiting for " + items.Find(i => i.Id == item.Dependency)?.Title;
            else if (!item.Ready || !item.Approved) reason = "3. Needs readiness and approval";
            else if (limits.Length == 0) reason = "5. Choose an account";
            else if (limits.Any(w => !w.SignedIn)) reason = "6. Sign-in unconfirmed";
            else if (item.Estimate <= 0) reason = "7. Missing estimate";
            else if (limits.FirstOrDefault(w => w.Reset <= now || room[w.Id] == null || room[w.Id] < item.Estimate) is Window blocked)
                reason = "8. " + blocked.Label + " · " + (blocked.Reset <= now ? "refresh after reset" : room[blocked.Id]?.ToString() ?? "unknown") + " available";
            else if (!Preview.Fits(item, windows)) reason = "10. Request exceeds Tutti limits";
            else
            {
                reason = "Scheduled";
                foreach (var w in limits) room[w.Id] -= item.Estimate;
            }
            result.Add(new(item, reason));
        }
        return result.OrderByDescending(d => d.Reason == "Scheduled").ToList();
    }
}
class PlannerWorker(Action refresh) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        do refresh(); while (await timer.WaitForNextTickAsync(token));
    }
}
