using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Features.Roadmap;
using Guizzo.Shared;

namespace Guizzo.Features.Planning;

public record WindowChange(string Id, decimal? Reserve, decimal? Remaining);
public record GoalChange(string Id, int? Priority);
public record ItemChange(string Id, int? Effort, int? Value, decimal? Estimate, string? Due);
public record Simulation(List<WindowChange>? Windows, List<GoalChange>? Goals, List<ItemChange>? Items, bool Apply, DateTimeOffset? At = null);
public record Simulated(string ItemId, string Title, bool Scheduled, string Reason);

public static class PlanningEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store)
    {
        api.MapGet("/plan/explanation/{id}", (string id) => store.Read(w => Outlook.Explain(w, Ranking.Build(w), id) ?? throw new Missing("The suggestion")));

        api.MapPost("/simulations", (Simulation input) =>
        {
            object Result(World w)
            {
                // A simulated clock never replaces the operating clock, so it is ignored when applying.
                if (!input.Apply && input.At is { } at) w.Now = at;
                Change(w, input);
                var plan = Ranking.Build(w);
                return new
                {
                    plan = plan.Select(p => new Simulated(p.ItemId, p.Title, p.Scheduled, p.Reason)),
                    slipping = Outlook.Slipping(w, plan),
                };
            }
            // Without "apply" the changes are made to a view that is never saved.
            return input.Apply ? store.Write(Result) : store.Read(Result);
        });
    }

    static void Change(World world, Simulation input)
    {
        foreach (var change in input.Windows ?? [])
        {
            var window = world.Window(change.Id);
            if (change.Reserve is { } reserve)
            {
                new Checks().Require(reserve >= 0 && (window.Allowance == null || reserve <= window.Allowance), "reserve",
                    "The reserve is between 0 and the allowance.").ThrowIfAny();
                window.Reserve = reserve;
                window.Version++;
            }
            if (change.Remaining is { } remaining) CapacityEndpoints.Observe(world, window, remaining);
        }
        foreach (var change in input.Goals ?? [])
        {
            var goal = world.Goal(change.Id);
            if (change.Priority is not { } priority) continue;
            new Checks().Require(priority is >= 1 and <= 5, "priority", "Choose a priority from 1 to 5.").ThrowIfAny();
            goal.Priority = priority;
            goal.Version++;
        }
        foreach (var change in input.Items ?? [])
        {
            var item = world.Item(change.Id);
            var bound = Execution.Envelope.Bound(item);
            new Checks().Require(change.Effort is null or 1 or 2 or 3 or 5 or 8, "effort", "Effort is 1, 2, 3, 5 or 8.")
                .Require(change.Value is null or >= 1 and <= 5, "value", "Value is 1 to 5.")
                .Require(change.Estimate is null or > 0, "estimate", "Enter an estimate above 0.")
                .Require(string.IsNullOrEmpty(change.Due) || Validation.Date(change.Due), "due", "Enter a date.").ThrowIfAny();
            item.Effort = change.Effort ?? item.Effort;
            item.Value = change.Value ?? item.Value;
            if (change.Due != null) item.Due = change.Due == "" ? null : change.Due;
            if (change.Estimate is { } amount)
                item.Estimates = [.. item.Estimates.Select(e => new Estimate { Provider = e.Provider, Unit = e.Unit, Amount = amount })];
            item.Version++;
            if (Execution.Envelope.Bound(item) != bound)
            {
                item.Approved = false;
                item.ApprovedAt = null;
                world.Note(item.Id, "Approval removed by an applied what-if change");
            }
        }
    }
}
