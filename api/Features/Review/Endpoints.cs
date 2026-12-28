using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Shared;

namespace Guizzo.Features.Review;

public record Commitments(string? Week, List<string>? ItemIds);
public record Alignment(int Aligned, int Total, int? Percent, List<GoalShare> Goals);
public record GoalShare(string GoalId, string Title, int Points, string Change);
public record Efficiency(string WindowId, string Window, string Provider, string Unit, decimal? Used, decimal? Usable, int? Percent, decimal? Unused, bool Estimated);
public record Drift(
    int? UnalignedPercent, List<string> UnalignedAccepted, List<string> IdleGoals, List<string> OverdueGoals, List<string> UnalignedWork, bool None);

/// <summary>Alignment, goal progress and capacity efficiency, kept apart.</summary>
public static class Measures
{
    public static Alignment Alignment(World world, DateTimeOffset from, DateTimeOffset to)
    {
        var accepted = world.Dispatches.Where(d => d.AcceptedAt >= from && d.AcceptedAt < to).ToList();
        var total = accepted.Sum(d => d.AcceptedEffort ?? 0);
        var aligned = accepted.Where(d => d.Aligned == true).Sum(d => d.AcceptedEffort ?? 0);
        var goals = world.Goals.OrderBy(g => g.Priority).ThenBy(g => g.Id, StringComparer.Ordinal).Select(g => new GoalShare(
            g.Id, g.Title, accepted.Where(d => d.Aligned == true && d.AcceptedGoalId == g.Id).Sum(d => d.AcceptedEffort ?? 0),
            Change(world, g, from, to))).ToList();
        return new(aligned, total, total == 0 ? null : (int)Math.Round(100m * aligned / total), goals);
    }

    public static string Change(World world, Goal goal, DateTimeOffset from, DateTimeOffset to)
    {
        var inside = world.CheckIns.Where(c => c.GoalId == goal.Id && c.Time >= from && c.Time < to).OrderBy(c => c.Time).ToList();
        if (inside.Count == 0) return "no outcome change was observed";
        var before = world.CheckIns.Where(c => c.GoalId == goal.Id && c.Time < from).OrderBy(c => c.Time).LastOrDefault()?.Value ?? goal.Baseline;
        return $"{goal.Metric}: {before:0.####} → {inside[^1].Value:0.####} {goal.Unit}";
    }

    public static Drift Drift(World world, DateTimeOffset from, DateTimeOffset to)
    {
        var alignment = Alignment(world, from, to);
        var today = world.Now.ToString("yyyy-MM-dd");
        var idle = world.Goals.Where(g => g.Status == "Active" && !world.Dispatches.Any(d => d.AcceptedAt >= from && d.AcceptedAt < to && d.AcceptedGoalId == g.Id))
            .Select(g => g.Title).ToList();
        var overdue = world.Goals.Where(g => g.Status == "Active" && string.CompareOrdinal(g.Date, today) < 0).Select(g => g.Title).ToList();
        var unaligned = world.Items.Where(i => i.Ready && i.ClosedAt == null && i.Contribution == 0).Select(i => i.Title).ToList();
        int? share = alignment.Percent is { } percent ? 100 - percent : null;
        var strayed = world.Dispatches.Where(d => d.AcceptedAt >= from && d.AcceptedAt < to && d.Aligned != true)
            .Select(d => world.Item(d.ItemId).Title).ToList();
        return new(share, strayed, idle, overdue, unaligned, share is null or 0 && idle.Count == 0 && overdue.Count == 0 && unaligned.Count == 0);
    }

    static Efficiency Of(World world, Window window, decimal? allowance, decimal reserve, decimal? used, bool estimated)
    {
        var account = world.Account(window.AccountId);
        decimal? usable = allowance - reserve;
        var known = used != null && usable > 0;
        return new(window.Id, $"{account.Label} · {window.Label}", account.Provider, window.Unit, used, usable,
            known ? (int)Math.Round(100 * used!.Value / usable!.Value) : null,
            known ? Math.Max(0, usable!.Value - used!.Value) : null, estimated);
    }

    public static List<Efficiency> Current(World world) => [.. world.Windows.Select(w =>
    {
        var balance = Balance.Of(world, w);
        var known = balance.Status is "Current" or "Estimated";
        return Of(world, w, w.Allowance, w.Reserve, known ? balance.Used : null, balance.Status == "Estimated" || balance.Unconfirmed);
    })];

    public static List<Efficiency> Closed(World world, DateTimeOffset from, DateTimeOffset to) =>
        [.. world.Db.Periods.ToList().Where(p => p.End >= from && p.End < to).Select(p =>
            Of(world, world.Window(p.WindowId), p.Allowance, p.Reserve, p.Confidence == "Unknown" ? null : p.Used, p.Confidence != "Current"))];
}

public static class ReviewEndpoints
{
    /// <summary>A week runs from Monday 00:00 in the owner's zone.</summary>
    public static (string Week, DateTimeOffset From, DateTimeOffset To) Week(World world, string? date)
    {
        var zone = TimeZoneInfo.TryFindSystemTimeZoneById(world.Get("zone", "UTC"), out var found) ? found : TimeZoneInfo.Utc;
        var day = DateOnly.TryParseExact(date, "yyyy-MM-dd", out var given) ? given
            : DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(world.Now, zone).DateTime);
        var monday = day.AddDays(-(((int)day.DayOfWeek + 6) % 7));
        DateTimeOffset Start(DateOnly d)
        {
            var local = d.ToDateTime(TimeOnly.MinValue);
            while (zone.IsInvalidTime(local)) local = local.AddMinutes(30);
            return new DateTimeOffset(local, zone.GetUtcOffset(local)).ToUniversalTime();
        }
        return (monday.ToString("yyyy-MM-dd"), Start(monday), Start(monday.AddDays(7)));
    }

    public static void Map(IEndpointRouteBuilder api, Store store)
    {
        api.MapGet("/review", (string? week) =>
        {
            var view = store.Read(w => Build(w, week));
            var (found, digest, closed) = (view.Week, view.Digest, view.Closed);
            if (!closed) return view;
            // A closed week remembers what it first showed, so later data is marked as a revision.
            var revised = store.Write(w =>
            {
                var snapshot = w.Db.Reviews.Find(found);
                if (snapshot == null)
                {
                    w.Db.Add(new ReviewSnapshot { Week = found, Digest = digest });
                    return false;
                }
                if (snapshot.Digest != digest) snapshot.Revised = true;
                return snapshot.Revised;
            });
            return view with { Revised = revised };
        });
        api.MapPost("/review/commitments", (Commitments input) => store.Write(w =>
        {
            var (week, _, _) = Week(w, input.Week);
            var ids = input.ItemIds ?? [];
            new Checks().Require(ids.All(id => w.Items.Any(i => i.Id == id && i.ClosedAt == null)), "itemIds", "Choose open backlog work.").ThrowIfAny();
            w.Db.Commitments.RemoveRange(w.Db.Commitments.Where(c => c.Week == week));
            foreach (var id in ids.Distinct())
            {
                var item = w.Item(id);
                w.Db.Add(new Commitment { Week = week, ItemId = id, At = w.Now });
                item.Horizon = "Now";
                item.Version++;
                w.Note(id, "Committed for the next week");
            }
            return new { week };
        }));
    }

    public record View(
        string Week, DateTimeOffset From, DateTimeOffset To, bool Closed, bool Revised, string Digest, Alignment Alignment, Drift Drift,
        List<object> Completed, List<object> Failed, List<Efficiency> Utilization, List<object> Accuracy, List<object> Commitments);

    static View Build(World w, string? date)
    {
        var (week, from, to) = Week(w, date);
        var alignment = Measures.Alignment(w, from, to);
        var completed = w.Dispatches.Where(d => d.AcceptedAt >= from && d.AcceptedAt < to).OrderBy(d => d.AcceptedAt)
            .Select(d => (object)new { d.ItemId, title = w.Item(d.ItemId).Title, d.AcceptedAt, points = d.AcceptedEffort, d.Aligned }).ToList();
        var failed = w.Dispatches.Where(d => d.Status is "failed" or "cancelled" or "rejected" && d.FinishedAt >= from && d.FinishedAt < to)
            .OrderBy(d => d.FinishedAt)
            .Select(d => (object)new { d.Id, title = w.Item(d.ItemId).Title, status = Execution.Dispatches.Label(d), d.FinishedAt }).ToList();
        var closed = Measures.Closed(w, from, to);
        var utilization = w.Now >= from && w.Now < to ? closed.Concat(Measures.Current(w)).ToList() : closed;
        var accuracy = w.Dispatches.Where(d => d.FinishedAt >= from && d.FinishedAt < to).OrderBy(d => d.FinishedAt)
            .SelectMany(d => w.Reservations.Where(r => r.DispatchId == d.Id).Select(r =>
            {
                var reported = w.Usages.Where(u => u.DispatchId == d.Id && u.WindowId == r.WindowId && !u.Superseded && u.Confirmed).ToList();
                return (object)new
                {
                    title = w.Item(d.ItemId).Title, r.Unit, estimated = r.Amount,
                    reported = reported.Count == 0 ? (decimal?)null : reported.Sum(u => u.Amount),
                    difference = reported.Count == 0 ? (decimal?)null : reported.Sum(u => u.Amount) - r.Amount,
                };
            })).ToList();
        var commitments = w.Db.Commitments.Where(c => c.Week == week).ToList()
            .Select(c => (object)new { c.ItemId, title = w.Items.Find(i => i.Id == c.ItemId)?.Title }).ToList();
        var drift = Measures.Drift(w, from, to);
        var digest = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(
            new { alignment, completed, failed, closed, accuracy }, Json.Options))));
        return new(week, from, to, to <= w.Now, false, digest, alignment, drift, completed, failed, utilization, accuracy, commitments);
    }
}
