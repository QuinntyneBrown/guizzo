using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Features.Planning;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record Attempt(int Number, long? Tokens, decimal? CostUsd);

/// <summary>State changes of a dispatch. Every change and its audit record share one transaction.</summary>
public static class Dispatches
{
    public static bool IsOpen(Dispatch d) => d.Status is "pending" or "queued" or "running" or "blocked" or "ambiguous" or "unknown" or "defect";

    public static bool IsFinal(Dispatch d) => d.Status is "succeeded" or "failed" or "cancelled" or "rejected" or "released" or "closed";

    public static string Label(Dispatch d) => d.Status switch
    {
        "succeeded" => "Awaiting review",
        "closed" => "Closed",
        _ when d.CancelRequested && IsOpen(d) => "Cancelling",
        _ => char.ToUpperInvariant(d.Status[0]) + d.Status[1..],
    };

    /// <summary>Why this item cannot be sent now, or null when it can.</summary>
    public static string? Refusal(World world, WorkItem item, out Placement? placement)
    {
        placement = Ranking.Build(world).Find(p => p.ItemId == item.Id);
        if (world.Get("stopped", false)) return "Dispatch is stopped. Resume it to send.";
        if (placement is not { Scheduled: true }) return "This item is not eligible: " + (placement?.Reason ?? "closed");
        return placement.Wait;
    }

    public static Dispatch Preview(World world, string itemId, string destination, object? callback = null)
    {
        var item = world.Item(itemId);
        var provider = item.Providers.FirstOrDefault();
        if (provider != null && Envelope.Oversize(item, provider) is { } oversize) throw new Invalid("item", oversize);
        if (Refusal(world, item, out var placement) is { } refusal) throw new Invalid("item", refusal);
        foreach (var old in world.Dispatches.Where(d => d.ItemId == itemId && d.Status == "preview").ToList())
            world.Remove(world.Dispatches, old);
        var id = World.NewId("d-");
        return world.Add(world.Dispatches, new Dispatch
        {
            Id = id, ItemId = item.Id, AccountId = placement!.AccountId!, Provider = placement.Provider!, Key = "gz-" + id,
            Body = Envelope.Body(item, placement.Provider!, id, callback), Destination = destination, Status = "preview", CreatedAt = world.Now,
        });
    }

    /// <summary>Whether the stored request still says what the item now asks, ignoring the callback hint.</summary>
    static bool Same(string now, string stored)
    {
        var sent = System.Text.Json.Nodes.JsonNode.Parse(stored)!.AsObject();
        sent.Remove("callback");
        return System.Text.Json.Nodes.JsonNode.DeepEquals(System.Text.Json.Nodes.JsonNode.Parse(now), sent);
    }

    /// <summary>Commits the approval, the holds, the key and the exact bytes before anything is sent.</summary>
    public static void Confirm(World world, Dispatch dispatch, string destination, string origin = "manual")
    {
        if (dispatch.Status != "preview") return;
        var item = world.Item(dispatch.ItemId);
        if (item.Sample) throw new Invalid("item", "Sample dispatch disabled. Sample work is never sent.");
        if (Refusal(world, item, out var placement) is { } refusal) throw new Invalid("item", refusal);
        if (placement!.Provider != dispatch.Provider || placement.AccountId != dispatch.AccountId || destination != dispatch.Destination
            || !Same(Envelope.Body(item, dispatch.Provider, dispatch.Id), dispatch.Body))
            throw new Invalid("item", "Something changed since the preview. Review the request again.");
        foreach (var fit in placement.Fits)
            world.Add(world.Reservations, new Reservation
            {
                DispatchId = dispatch.Id, WindowId = fit.WindowId, PeriodStart = world.Window(fit.WindowId).PeriodStart,
                Amount = fit.Amount, Unit = fit.Unit,
            });
        dispatch.Status = "pending";
        dispatch.Origin = origin;
        dispatch.FirstSentAt = world.Now;
        world.Audit(dispatch.Id, origin == "queue" ? "queue" : "owner", "Preview confirmed", "Held for " + dispatch.Provider);
        world.Note(item.Id, origin == "queue" ? "Sent by the rolling queue" : "Sent after your confirmation");
    }

    /// <summary>Books usage once, against the period the dispatch was sent in, and releases its holds.</summary>
    public static void Settle(World world, Dispatch dispatch, IReadOnlyList<Attempt>? attempts = null)
    {
        if (dispatch.Settled) return;
        var ran = dispatch.Agent != null || dispatch.Turns != null || dispatch.Status is "succeeded" or "failed";
        attempts ??= [new(1, dispatch.InputTokens + dispatch.OutputTokens, dispatch.CostUsd)];
        foreach (var hold in world.Reservations.Where(r => r.DispatchId == dispatch.Id && !r.Released))
        {
            hold.Released = true;
            if (dispatch.Status is "rejected" or "released") continue;
            var window = world.Window(hold.WindowId);
            var reading = world.Observations.Where(o => o.WindowId == window.Id && o.PeriodStart == hold.PeriodStart)
                .OrderBy(o => o.At).LastOrDefault()?.Id ?? 0;
            var reported = attempts.Select(a => (a.Number, Reported: Comparable(world, dispatch.Provider, window, a)))
                .Where(a => a.Reported.Amount != null).ToList();
            var confirmed = reported.Count > 0;
            var entries = confirmed ? reported.Select(a => (a.Number, a.Reported.Amount!.Value, a.Reported.Calibration)).ToList()
                : ran ? [(1, hold.Amount, (string?)null)] : [];
            foreach (var (number, amount, calibration) in entries)
                world.Add(world.Usages, new Usage
                {
                    DispatchId = dispatch.Id, WindowId = window.Id, PeriodStart = hold.PeriodStart, Amount = amount, Unit = window.Unit,
                    Confirmed = confirmed, Attempt = number, At = world.Now, ObservationId = reading, CalibrationId = calibration,
                });
        }
        dispatch.Settled = true;
        dispatch.FinishedAt = world.Now;
        world.Audit(dispatch.Id, "guizzo", "Usage settled", Label(dispatch));
    }

    /// <summary>Reported usage in the window's unit. Null when the run reports nothing comparable.</summary>
    static (decimal? Amount, string? Calibration) Comparable(World world, string provider, Window window, Attempt attempt)
    {
        if (window.Unit == "tokens") return (attempt.Tokens, null);
        if (window.Unit == "cost" && window.Currency == "USD") return (attempt.CostUsd, null);
        var calibration = world.Calibrations.Where(c => c.Provider == provider && c.FromUnit == "tokens" && c.ToUnit == window.Unit)
            .OrderByDescending(c => c.At).FirstOrDefault();
        return calibration == null ? (null, null) : (attempt.Tokens * calibration.Factor, calibration.Id);
    }

    public static void Change(World world, Dispatch dispatch, string status, string actor, string what)
    {
        if (dispatch.Status == status) return;
        dispatch.Status = status;
        world.Audit(dispatch.Id, actor, what, Label(dispatch));
        if (IsFinal(dispatch)) Settle(world, dispatch);
    }
}
