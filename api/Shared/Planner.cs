using Guizzo.Features.Execution;

namespace Guizzo.Shared;

/// <summary>Renews windows, reconciles dispatches and runs the queue. A failed pass is reported and a later one runs.</summary>
public class Planner(Store store, Courier courier, Queue queue, Workflows workflows, ILogger<Planner> log) : BackgroundService
{
    readonly TaskCompletionSource reconciled = new(TaskCreationOptions.RunContinuationsAsynchronously);
    int failNext;

    /// <summary>Completes after the first pass since start.</summary>
    public Task Reconciled => reconciled.Task;

    public string? Error { get; private set; }

    public void FailNext() => Interlocked.Exchange(ref failNext, 1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(500));
        var pass = 0;
        try
        {
            do
            {
                try
                {
                    if (Interlocked.Exchange(ref failNext, 0) == 1) throw new InvalidOperationException("Test failure");
                    store.Read(_ => true);
                    await courier.Pass();
                    reconciled.TrySetResult();
                    await queue.Pass();
                    if (pass++ % 4 == 0) await workflows.Pass();
                    if (pass > 1) Error = Error != null && pass % 20 != 0 ? Error : null;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    var reference = Guid.NewGuid().ToString("N")[..8];
                    Error = $"The last planner pass failed (reference {reference}). Guizzo tries again.";
                    log.LogError("Planner pass {Reference} failed: {Type}", reference, ex.GetType().Name);
                    reconciled.TrySetResult();
                }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) { }
        finally { courier.Stop(); }
    }
}
