using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Features.Execution;
using Guizzo.Shared;

namespace Guizzo.Features.Planning;

public record Fit(string WindowId, string Label, decimal Amount, string Unit, decimal Available, bool Estimated);

public record Placement(
    string ItemId, string Title, string? Provider, string? AccountId, bool Scheduled, int? Constraint, string Reason,
    bool OwnerChoice, string? Wait, string? DecidedBy, Fit[] Fits, DateTimeOffset? Reset, bool Open);

public record Limits(int Concurrency = 1, int MaxTimeSeconds = 7200, decimal MaxCost = 0);

/// <summary>
/// The same stored state and instant always give the same plan: constraints run in their
/// fixed order, eligible work is ordered lexicographically and capacity is debited in that order.
/// </summary>
public class Ranking(World world)
{
    readonly Dictionary<string, decimal?> room = world.Windows.ToDictionary(w => w.Id, w => Balance.Of(world, w).Available);

    public static List<Placement> Build(World world) => new Ranking(world).Run();

    Goal? Target(WorkItem item) => world.Goals.Find(g => g.Id == item.GoalId && g.Status == "Active");

    /// <summary>The confirmed account of a provider, or the first account when none is confirmed.</summary>
    Account? AccountFor(string provider) =>
        world.Accounts.Where(a => a.Provider == provider).OrderByDescending(a => a.Confirmed).ThenBy(a => a.Label, StringComparer.Ordinal).FirstOrDefault();

    Window[] WindowsOf(Account? account) => account == null ? [] :
        [.. world.Windows.Where(w => w.AccountId == account.Id)
            .OrderBy(w => w.Reset ?? DateTimeOffset.MaxValue).ThenBy(w => w.Id, StringComparer.Ordinal)];

    public static decimal? EstimateIn(World world, WorkItem item, string provider, string unit)
    {
        var mine = item.Estimates.Where(e => e.Provider == provider && e.Amount > 0).ToList();
        if (mine.Find(e => e.Unit == unit) is { } direct) return direct.Amount;
        foreach (var estimate in mine)
            if (world.Calibrations.Where(c => c.Provider == provider && c.FromUnit == estimate.Unit && c.ToUnit == unit)
                    .OrderByDescending(c => c.At).FirstOrDefault() is { } calibration)
                return estimate.Amount * calibration.Factor;
        return null;
    }

    DateTimeOffset? SoonestAtRisk(WorkItem item) => item.Providers
        .SelectMany(p => WindowsOf(AccountFor(p)))
        .Where(w => room[w.Id] > 0 && w.Reset != null)
        .Select(w => w.Reset).Min();

    decimal LargestEstimate(WorkItem item) => item.Estimates.Count == 0 ? 0 : item.Estimates.Max(e => e.Amount);

    /// <summary>The ranking keys in order, each as (name, comparison).</summary>
    (string Name, Func<WorkItem, WorkItem, int> Compare)[] Keys(Dictionary<string, DateTimeOffset?> risk) =>
    [
        ("your pin", (a, b) => b.Pinned.CompareTo(a.Pinned)),
        ("goal priority", (a, b) => (Target(a)?.Priority ?? 6).CompareTo(Target(b)?.Priority ?? 6)),
        ("contribution × value", (a, b) => Weight(b).CompareTo(Weight(a))),
        ("deadline", (a, b) => string.CompareOrdinal(a.Due ?? "9999-12-31", b.Due ?? "9999-12-31")),
        ("allowance at risk", (a, b) => (risk[a.Id] ?? DateTimeOffset.MaxValue).CompareTo(risk[b.Id] ?? DateTimeOffset.MaxValue)),
        ("fit", (a, b) => LargestEstimate(b).CompareTo(LargestEstimate(a))),
        ("item ID", (a, b) => string.CompareOrdinal(a.Id, b.Id)),
    ];

    /// <summary>The first ranking key on which two items differ.</summary>
    public static string Separates(World world, WorkItem first, WorkItem second)
    {
        var ranking = new Ranking(world);
        var risk = new Dictionary<string, DateTimeOffset?> { [first.Id] = ranking.SoonestAtRisk(first), [second.Id] = ranking.SoonestAtRisk(second) };
        return ranking.Keys(risk).First(k => k.Compare(first, second) != 0).Name;
    }

    static int Weight(WorkItem item) => (item.Contribution ?? 0) * (item.Value ?? 0);

    List<Placement> Run()
    {
        var limits = world.Get("limits", new Limits());
        var risk = world.Items.ToDictionary(i => i.Id, SoonestAtRisk);
        var keys = Keys(risk);
        var order = world.Items.Where(i => i.ClosedAt == null).ToList();
        order.Sort((a, b) => keys.Select(k => k.Compare(a, b)).FirstOrDefault(c => c != 0));

        var open = world.Dispatches.Count(d => Dispatches.IsOpen(d));
        var result = new List<Placement>();
        for (var index = 0; index < order.Count; index++)
        {
            var item = order[index];
            var decidedBy = index + 1 < order.Count ? keys.First(k => k.Compare(item, order[index + 1]) != 0).Name : null;
            result.Add(Place(item, limits, open) with { DecidedBy = decidedBy });
        }
        return [.. result.OrderByDescending(p => p.Scheduled || p.Open)];
    }

    Placement Blocked(WorkItem item, int? constraint, string reason, string? provider = null, Account? account = null) =>
        new(item.Id, item.Title, provider, account?.Id, false, constraint, reason, item.Pinned, null, null, [], null, false);

    Placement Place(WorkItem item, Limits limits, int open)
    {
        var dispatch = world.Dispatches.Where(d => d.ItemId == item.Id && d.Status != "preview").OrderBy(d => d.CreatedAt).LastOrDefault();
        if (dispatch != null && (Dispatches.IsOpen(dispatch) || dispatch.Status == "succeeded"))
            return Blocked(item, null, Dispatches.Label(dispatch), dispatch.Provider, world.Accounts.Find(a => a.Id == dispatch.AccountId)) with { Open = true };
        if (item.Declined) return Blocked(item, null, "Declined");
        if (item.DeferUntil > world.Now) return Blocked(item, null, "Deferred until " + item.DeferUntil.Value.ToString("u"));
        if (Target(item) == null || item.Contribution is null or <= 0) return Blocked(item, 1, "1. No active goal or contribution");
        var unmet = item.Dependencies.Select(id => world.Items.Find(i => i.Id == id)).FirstOrDefault(d => d is { ClosedAt: null });
        if (unmet != null) return Blocked(item, 2, "2. Waiting for " + unmet.Title);
        if (!item.Ready || !item.Approved) return Blocked(item, 3, item.Ready ? "3. Needs your approval" : "3. Needs readiness and approval");
        if (!RepositoryAllowed(item)) return Blocked(item, 4, "4. Repository or ref is not the one you allowed");
        if (item.Providers.Count == 0) return Blocked(item, 5, "5. Approve a provider");
        var enabled = world.Get("providers", Providers.All);
        var candidates = item.Providers.Where(enabled.Contains)
            .Select(p => (Provider: p, Account: AccountFor(p)))
            .Select(c => (c.Provider, c.Account, Windows: WindowsOf(c.Account)))
            .Select(c => (c.Provider, c.Account, c.Windows, Failure: Failure(item, c.Provider, c.Account, c.Windows, limits)))
            .ToList();
        if (candidates.Count == 0) return Blocked(item, 5, "5. The approved provider is turned off");
        var fitting = candidates.Where(c => c.Failure == null)
            .OrderBy(c => c.Windows[0].Reset ?? DateTimeOffset.MaxValue)
            .ThenBy(c => Array.IndexOf(Providers.All, c.Provider))
            .ToList();
        if (fitting.Count == 0)
        {
            var worst = candidates.OrderByDescending(c => c.Failure!.Value.Number).ThenBy(c => Array.IndexOf(Providers.All, c.Provider)).First();
            return Blocked(item, worst.Failure!.Value.Number, worst.Failure.Value.Reason, worst.Provider, worst.Account);
        }
        var chosen = fitting[0];
        var fits = chosen.Windows.Select(w =>
        {
            var amount = EstimateIn(world, item, chosen.Provider, w.Unit)!.Value;
            var available = room[w.Id]!.Value;
            room[w.Id] = available - amount;
            return new Fit(w.Id, w.Label, amount, w.Unit, available, Balance.Of(world, w).Status == "Estimated"
                || !item.Estimates.Any(e => e.Provider == chosen.Provider && e.Unit == w.Unit));
        }).ToArray();
        var wait = open >= limits.Concurrency ? $"10. Waits for the open job (limit {limits.Concurrency} at a time)" : null;
        return new(item.Id, item.Title, chosen.Provider, chosen.Account!.Id, true, null, "Scheduled", item.Pinned, wait, null,
            fits, chosen.Windows[0].Reset, false);
    }

    (int Number, string Reason)? Failure(WorkItem item, string provider, Account? account, Window[] windows, Limits limits)
    {
        if (account == null) return (6, $"6. Add the {provider} account signed in on the Tutti computer");
        if (!account.Confirmed) return (6, $"6. Sign-in unconfirmed for {provider} {account.Label}");
        if (windows.Length == 0 || item.Estimates.All(e => e.Provider != provider || e.Amount <= 0))
            return windows.Length == 0 ? (8, $"8. No allowance window for {provider} {account.Label}") : (7, $"7. Missing estimate for {provider}");
        if (windows.FirstOrDefault(w => EstimateIn(world, item, provider, w.Unit) == null) is { } unitless)
            return (7, $"7. No {unitless.Unit} estimate or calibration for {unitless.Label}");
        foreach (var window in windows)
        {
            if (room[window.Id] is not { } available)
                return (8, $"8. {window.Label} · {Balance.Of(world, window).Status.ToLowerInvariant()} allowance");
            if (EstimateIn(world, item, provider, window.Unit) > available)
                return (8, $"8. {window.Label} · {available:0.##} available");
        }
        if (world.Blocks.Find(b => b.Provider == provider) is { } block) return (9, $"9. {provider} is blocked: {block.Reason}");
        if (item.TimeLimitSeconds > limits.MaxTimeSeconds)
            return (10, $"10. Time limit exceeds your safety limit of {limits.MaxTimeSeconds} seconds");
        if (limits.MaxCost > 0 && item.CostLimit > limits.MaxCost)
            return (10, $"10. Cost limit exceeds your safety limit of {limits.MaxCost:0.##}");
        if (!Envelope.Fits(world, item, account)) return (10, "10. Request exceeds Tutti limits");
        return null;
    }

    bool RepositoryAllowed(WorkItem item)
    {
        if (item.Repository == "") return true;
        if (item.Ref == "") return false;
        var feature = world.Features.Find(f => f.Id == item.FeatureId);
        var milestone = world.Milestones.Find(m => m.Id == item.MilestoneId);
        var allowed = feature?.Repository is { Length: > 0 } ? (feature.Repository, feature.Ref)
            : milestone?.Repository is { Length: > 0 } ? (milestone.Repository, milestone.Ref)
            : (item.Repository, item.Ref);
        return allowed == (item.Repository, item.Ref);
    }
}
