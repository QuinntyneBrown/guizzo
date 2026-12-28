using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Capacity;

public static class Providers
{
    public static readonly string[] All = ["claude", "codex", "agy", "copilot"];
    public static readonly string[] Units = ["requests", "credits", "tokens", "percent", "minutes", "cost"];

    public static string Capability(string provider) => provider switch
    {
        "claude" => "Reports tokens, turns and an estimated cost.",
        "codex" => "Reports tokens and turns.",
        _ => "Reports no tokens, turns or cost.",
    };

    public static object[] Describe() => [.. All.Select(p => (object)new
    {
        id = p,
        name = p switch { "claude" => "Claude Code", "codex" => "OpenAI Codex", "agy" => "Google Antigravity", _ => "GitHub Copilot" },
        reports = Capability(p),
        entered = "Balances, windows, plan, account and model are entered by you or unknown.",
    })];
}

/// <summary>Closes a window at its reset and opens the next period.</summary>
public static class Renewal
{
    public static bool Advance(World world)
    {
        var changed = false;
        foreach (var window in world.Windows.Where(w => w.Reset <= world.Now).ToList())
        {
            var balance = Balance.Of(world, window, int.MaxValue);
            world.Db.Add(new PeriodRecord
            {
                WindowId = window.Id, Start = window.PeriodStart, End = window.Reset!.Value,
                Allowance = window.Allowance, Reserve = window.Reserve, Used = balance.Used,
                Source = balance.Source ?? "manual", Confidence = balance.Status,
            });
            var ended = window.Reset.Value;
            if (window.RenewHours > 0 && window.Allowance != null)
            {
                var (start, next) = Next(window, world.Now);
                window.PeriodStart = start;
                window.Reset = next;
                world.Add(world.Observations, new Observation
                {
                    WindowId = window.Id, PeriodStart = start, Amount = window.Allowance, Unit = window.Unit,
                    Source = "estimate", At = start, Reset = next, Zone = window.Zone,
                });
            }
            else
            {
                window.PeriodStart = ended;
                window.Reset = null;
            }
            changed = true;
        }
        return changed;
    }

    /// <summary>The period that contains now, keeping the local reset time across clock changes.</summary>
    static (DateTimeOffset Start, DateTimeOffset Reset) Next(Window window, DateTimeOffset now)
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById(window.Zone);
        var local = TimeZoneInfo.ConvertTime(window.Reset!.Value, zone).DateTime;
        var next = window.Reset.Value;
        DateTimeOffset start;
        do
        {
            start = next;
            local = local.AddHours(window.RenewHours);
            var valid = local;
            while (zone.IsInvalidTime(valid)) valid = valid.AddMinutes(1);
            var offset = zone.IsAmbiguousTime(valid) ? zone.GetAmbiguousTimeOffsets(valid).Max() : zone.GetUtcOffset(valid);
            next = new DateTimeOffset(valid, offset).ToUniversalTime();
        } while (next <= now);
        return (start, next);
    }
}

/// <summary>What one window holds now, and where the figure came from.</summary>
public record Balance(
    decimal? Remaining, decimal Held, decimal Reserve, decimal? Available, decimal? Used,
    string Status, string? Source, DateTimeOffset? ObservedAt, double? AgeHours, string? CalibrationId, bool Unconfirmed)
{
    public static int FreshHours(World world) => world.Get("freshHours", 24);

    public static Balance Of(World world, Window window) => Of(world, window, FreshHours(world));

    public static Balance Of(World world, Window window, int freshHours)
    {
        var held = world.Reservations.Where(r => r.WindowId == window.Id && !r.Released).Sum(r => r.Amount);
        var observed = world.Observations
            .Where(o => o.WindowId == window.Id && o.PeriodStart == window.PeriodStart)
            .OrderBy(o => o.At).LastOrDefault();
        if (observed?.Amount == null)
            return new(null, held, window.Reserve, null, null, "Unknown", null, null, null, null, false);
        var later = world.Usages
            .Where(u => u.WindowId == window.Id && u.PeriodStart == window.PeriodStart && !u.Superseded && u.ObservationId == observed.Id && u.Unit == window.Unit)
            .ToList();
        var remaining = observed.Amount.Value - later.Sum(u => u.Amount);
        var age = (world.Now - observed.At).TotalHours;
        var renewed = observed.Source == "estimate" && window.RenewHours > 0;
        var status = !renewed && age >= freshHours ? "Stale"
            : later.Count > 0 || observed.Source != "manual" || observed.CalibrationId != null ? "Estimated" : "Current";
        var source = later.Count > 0 ? "estimate" : observed.Source;
        decimal? available = status is "Current" or "Estimated" ? Math.Max(0, remaining - window.Reserve - held) : null;
        return new(remaining, held, window.Reserve, available,
            window.Allowance == null ? null : window.Allowance - remaining, status, source, observed.At, age,
            later.LastOrDefault(u => u.CalibrationId != null)?.CalibrationId ?? observed.CalibrationId, later.Any(u => !u.Confirmed));
    }
}
