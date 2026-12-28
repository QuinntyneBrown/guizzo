using Guizzo.Data;
using Guizzo.Features.Planning;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record QueueSettings
{
    public bool Enabled { get; init; }
    public List<string> Providers { get; init; } = [];
    public List<string> Repositories { get; init; } = [];
    public int? MaxJobs { get; init; }
    public decimal? MaxAmount { get; init; }
    public int? Concurrency { get; init; }
    public DateTimeOffset? Expires { get; init; }
    public int Sent { get; init; }
    public Dictionary<string, decimal> Used { get; init; } = [];
    public string? Reason { get; init; }
}

/// <summary>The opt-in rolling queue. It sends only preapproved work inside every limit and never starts a workflow.</summary>
public class Queue(Store store, Tutti tutti, Courier courier)
{
    public async Task Pass()
    {
        foreach (var id in store.Read(w => Advised(w).ToList()))
            if (store.Read(w => w.Get("queue", new QueueSettings()).Enabled)) await courier.Cancel(id);

        var next = store.Read(w => w.Get("queue", new QueueSettings()).Enabled);
        if (!next) return;
        var sent = store.Write(w => Take(w));
        if (sent != null) await courier.Send(sent);
    }

    /// <summary>Waiting jobs whose approval was removed or whose window has closed.</summary>
    public static IEnumerable<string> Advised(World world) => world.Dispatches
        .Where(d => d.JobId != null && d.Status is "queued" or "blocked" && !d.CancelRequested)
        .Where(d => world.Items.Find(i => i.Id == d.ItemId) is { Approved: false }
            || world.Reservations.Any(r => r.DispatchId == d.Id && !r.Released && world.Windows.Find(w => w.Id == r.WindowId)?.PeriodStart != r.PeriodStart))
        .Select(d => d.Id);

    /// <summary>Confirms at most one dispatch, or records why nothing is sent.</summary>
    string? Take(World world)
    {
        var queue = world.Get("queue", new QueueSettings());
        if (!queue.Enabled) return null;
        var stop = queue.Expires <= world.Now ? "The queue has expired."
            : queue.Sent >= queue.MaxJobs ? $"The limit of {queue.MaxJobs} job(s) is reached."
            : world.Get("stopped", false) ? "Dispatch is stopped."
            : tutti.Halted(world);
        string? id = null;
        if (stop == null && world.Dispatches.Count(Dispatches.IsOpen) >= queue.Concurrency)
            stop = $"Waiting: {queue.Concurrency} job(s) are open.";
        if (stop == null)
        {
            stop = "No preapproved work fits the queue limits.";
            foreach (var placement in Ranking.Build(world).Where(p => p.Scheduled && p.Wait == null))
            {
                var item = world.Item(placement.ItemId);
                var last = world.Dispatches.Where(d => d.ItemId == item.Id && d.Status != "preview").MaxBy(d => d.CreatedAt);
                // A finished attempt is never repeated on the strength of the approval it already used.
                if (item.Sample || last != null && !(item.ApprovedAt > last.FinishedAt)) continue;
                if (!queue.Providers.Contains(placement.Provider!)) continue;
                if (item.Repository != "" && !queue.Repositories.Contains(item.Repository)) continue;
                if (placement.Fits.Any(f => queue.Used.GetValueOrDefault(f.WindowId) + f.Amount > queue.MaxAmount))
                {
                    stop = $"The limit of {queue.MaxAmount:0.##} per window is reached.";
                    continue;
                }
                var dispatch = Dispatches.Preview(world, item.Id, tutti.Destination(world));
                Dispatches.Confirm(world, dispatch, tutti.Destination(world), "queue");
                var used = new Dictionary<string, decimal>(queue.Used);
                foreach (var fit in placement.Fits) used[fit.WindowId] = used.GetValueOrDefault(fit.WindowId) + fit.Amount;
                queue = queue with { Sent = queue.Sent + 1, Used = used };
                (stop, id) = (null, dispatch.Id);
                break;
            }
        }
        var next = queue with { Reason = stop };
        if (id != null || next.Reason != world.Get("queue", new QueueSettings()).Reason) world.Set("queue", next);
        return id;
    }
}
