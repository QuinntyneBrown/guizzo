using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Shared;

namespace Guizzo.Features.Planning;

public record NextAction(string Kind, string Title, string Detail, string? ItemId);
public record Alternative(string ItemId, string Title, string LowerBecause);
public record Explanation(
    string Goal, string Milestone, string WhyNow, string WhyProvider, string Resets, string Usage,
    List<Alternative> Alternatives, List<Alternative> Blocked, string? RunnerUp, List<Rule> Ladder);
public record Rule(string Name, string Detail, bool Decides);
public record Slip(string ItemId, string Title, string Due, string Reason);
public record NoFit(Dictionary<string, int> Failures, bool NeedsAllowances);
public record Forecast(string WindowId, decimal Planned, decimal? ProjectedUnused);

/// <summary>Everything said about a plan, derived from the same placements.</summary>
public static class Outlook
{
    public static NextAction Next(World world, List<Placement> plan)
    {
        if (world.Goals.Count == 0) return new("goal", "Create your first goal", "Work is ranked by the goal it moves.", null);
        if (plan.FirstOrDefault(p => p.Scheduled) is { } ready)
            return new("item", ready.Title, ready.Wait ?? "Ready to review and send", ready.ItemId);
        if (world.Dispatches.FirstOrDefault(d => d.Status == "succeeded") is { } done)
            return new("evidence", "Review the evidence for " + world.Item(done.ItemId).Title, "The job finished. Only you can accept the work.", done.ItemId);
        if (plan.FirstOrDefault(p => p.Constraint == 3) is { } approval)
            return new("approve", "Review and approve " + approval.Title, approval.Reason, approval.ItemId);
        if (plan.Where(p => p.Constraint != null).OrderByDescending(p => p.Constraint).FirstOrDefault() is { } blocked)
            return blocked.Constraint switch
            {
                8 => new("capacity", "Update your capacity", blocked.Title + " · " + blocked.Reason, blocked.ItemId),
                6 => new("account", "Confirm your signed-in account", blocked.Title + " · " + blocked.Reason, blocked.ItemId),
                _ => new("prepare", "Prepare " + blocked.Title, blocked.Reason, blocked.ItemId),
            };
        return world.Goals.Any(g => g.Status == "Active")
            ? new("work", "Add work toward your goals", "Nothing is waiting. Unused capacity stays unused.", null)
            : new("goal", "Resume or create a goal", "No goal is active.", null);
    }

    public static Explanation? Explain(World world, List<Placement> plan, string? itemId)
    {
        var chosen = plan.Find(p => p.ItemId == itemId);
        if (chosen == null) return null;
        var item = world.Item(chosen.ItemId);
        var goal = world.Goals.Find(g => g.Id == item.GoalId);
        var milestone = world.Milestones.Find(m => m.Id == item.MilestoneId);
        var account = world.Accounts.Find(a => a.Id == chosen.AccountId);
        var whyNow = !chosen.Scheduled ? chosen.Reason
            : chosen.OwnerChoice ? "Your choice: you pinned it first."
            : chosen.DecidedBy != null ? $"Ranked ahead of the next item by {chosen.DecidedBy}." : "It is the only eligible item.";
        var others = item.Providers.Count(p => p != chosen.Provider);
        var whyProvider = chosen.Provider == null ? "unknown"
            : others == 0 ? $"{chosen.Provider} {account?.Label} is the only provider you approved."
            : $"{chosen.Provider} {account?.Label} has the soonest reset among the approved providers that fit.";
        var usage = chosen.Fits.Length == 0 ? "unknown"
            : string.Join("; ", chosen.Fits.Select(f => $"{f.Amount:0.##} {f.Unit} of {f.Label} ({(f.Estimated ? "estimated" : "your estimate")})"));
        var resets = chosen.Reset is { } reset ? reset.ToString("u") : "unknown";
        var index = plan.IndexOf(chosen);
        var alternatives = plan.Skip(index + 1).Where(p => !p.Open && p.Constraint == null ? p.Scheduled : p.Constraint != null).Take(3)
            .Select(p => new Alternative(p.ItemId, p.Title, p.Constraint != null ? p.Reason : "Lower by " + Ranking.Separates(world, item, world.Item(p.ItemId)))).ToList();
        var blocked = plan.Where(p => p.Constraint != null && p.ItemId != itemId).Select(p => new Alternative(p.ItemId, p.Title, p.Reason)).ToList();
        var second = chosen.Scheduled ? plan.Skip(index + 1).FirstOrDefault(p => p.Scheduled) : null;
        var ladder = second == null ? [] : Ladder(world, item, world.Item(second.ItemId), chosen.DecidedBy);
        return new(goal?.Title ?? "unknown", milestone?.Title ?? "unknown", whyNow, whyProvider, resets, usage, alternatives, blocked,
            second?.Title, ladder);
    }

    /// <summary>The ranking rules in order against the runner-up; the first difference decides.</summary>
    static List<Rule> Ladder(World world, WorkItem first, WorkItem second, string? decidedBy)
    {
        int Priority(WorkItem i) => world.Goals.Find(g => g.Id == i.GoalId)?.Priority ?? 6;
        int Weight(WorkItem i) => (i.Contribution ?? 0) * (i.Value ?? 0);
        (string Key, string Name, string Detail)[] rules =
        [
            ("your pin", "Your pin", first.Pinned || second.Pinned ? "You pinned the first." : "Neither is pinned."),
            ("goal priority", "Goal priority", $"Priority {Priority(first)}, against {Priority(second)}."),
            ("contribution × value", "Contribution × value", $"{Weight(first)}, against {Weight(second)}."),
            ("deadline", "Deadline", $"{first.Due ?? "none"}, against {second.Due ?? "none"}."),
            ("allowance at risk", "Allowance at risk", "The provider whose window resets soonest comes first."),
            ("fit", "Size", "The larger estimate comes first."),
            ("item ID", "Item ID", "A fixed order settles an exact tie."),
        ];
        var decides = Array.FindIndex(rules, r => r.Key == decidedBy);
        return [.. rules.Select((r, i) => new Rule(r.Name,
            decides < 0 || i <= decides ? r.Detail + (i == decides ? " This decides." : "") : "Not needed.", i == decides))];
    }

    public static List<Slip> Slipping(World world, List<Placement> plan)
    {
        var today = world.Now.ToString("yyyy-MM-dd");
        return [.. plan.Where(p => !p.Open).Select(p => (p, item: world.Item(p.ItemId)))
            .Where(x => x.item.Due != null && !x.p.Scheduled)
            .Select(x =>
            {
                var earliest = x.p.Constraint == 8
                    ? world.Windows.Where(w => world.Accounts.Any(a => a.Id == w.AccountId && a.Id == x.p.AccountId) && w.Reset != null)
                        .Select(w => w.Reset!.Value.ToString("yyyy-MM-dd")).Order().FirstOrDefault()
                    : null;
                var past = string.CompareOrdinal(x.item.Due, today) < 0;
                var late = earliest != null && string.CompareOrdinal(earliest, x.item.Due) > 0;
                var reason = past ? "The deadline has passed. " + x.p.Reason
                    : late ? $"No room until the reset on {earliest}. " + x.p.Reason
                    : x.p.Constraint != null && x.p.Constraint != 8 ? "It can't start yet. " + x.p.Reason : null;
                return reason == null ? null : new Slip(x.item.Id, x.item.Title, x.item.Due!, reason);
            })
            .OfType<Slip>()];
    }

    public static NoFit? WhenNothingFits(World world, List<Placement> plan)
    {
        if (plan.Any(p => p.Scheduled)) return null;
        var failures = plan.Where(p => p.Constraint != null).GroupBy(p => p.Constraint!.Value).OrderBy(g => g.Key)
            .ToDictionary(g => Name(g.Key), g => g.Count());
        var unknown = world.Windows.Count == 0 || world.Windows.All(w => Balance.Of(world, w).Status == "Unknown");
        return new(failures, unknown);
    }

    static string Name(int constraint) => constraint switch
    {
        1 => "No active goal or contribution", 2 => "Waiting on a dependency", 3 => "Not ready or approved",
        4 => "Repository not allowed", 5 => "No approved provider", 6 => "Account not confirmed", 7 => "No estimate",
        8 => "Not enough known capacity", 9 => "Provider blocked", _ => "Over a limit",
    };

    public static List<Forecast> Forecasts(World world, List<Placement> plan) =>
        [.. world.Windows.Select(window =>
        {
            var planned = plan.Where(p => p.Scheduled).SelectMany(p => p.Fits).Where(f => f.WindowId == window.Id).Sum(f => f.Amount);
            var balance = Balance.Of(world, window);
            return new Forecast(window.Id, planned, balance.Available is { } available ? Math.Max(0, available - planned) : null);
        })];
}
