using System.Globalization;
using Guizzo.Data;
using Guizzo.Features.Execution;
using Guizzo.Features.Planning;
using Guizzo.Shared;

namespace Guizzo.Features.Roadmap;

public record GoalInput(string? Title, int Priority, string? Date, string? Metric, string? Unit, string? Direction, decimal Baseline, decimal Target, int? Version);
public record StatusInput(string? Status, int Version);
public record CheckInInput(decimal Value, string? Note, string? Measured);
public record ContainerInput(string? Title, string? GoalId, string? MilestoneId, string? Project, string? Repository, string? Ref, int? Version);
public record IdeaInput(string? Title);
public record WorkInput(
    string? Title, string? Prompt, string? Kind, string? GoalId, string? MilestoneId, string? FeatureId,
    int? Contribution, int? Value, int? Effort, bool Ready, List<string>? Checks, List<string>? Dependencies,
    List<string>? Providers, List<Estimate>? Estimates, string? Project, string? Repository, string? Ref,
    int? TimeLimitSeconds, decimal? CostLimit, bool Publish, string? Horizon, string? Due, int? Version);
public record VersionInput(int Version);
public record MoveInput(string? Direction, string? Before);
public record PreferenceInput(string? Mode, DateTimeOffset? Until);
public record HorizonInput(string? Horizon);

public static class Validation
{
    public static bool Date(string? value) => DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _);

    /// <summary>Empty, or an HTTPS address without credentials, query or fragment, together with a ref.</summary>
    public static Checks Repository(this Checks checks, string? url, string? @ref)
    {
        if (string.IsNullOrEmpty(url))
            return checks.Require(string.IsNullOrEmpty(@ref), "repository", "Enter the repository for this ref.");
        var valid = Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.UserInfo == "" && uri.Query == "" && uri.Fragment == "";
        return checks.Require(valid && url.Length <= 500, "repository", "Enter a credential-free HTTPS repository address.")
            .Require(!string.IsNullOrWhiteSpace(@ref) && @ref.Length <= 200, "ref", "Enter the allowed ref.");
    }
}

public static class RoadmapEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store)
    {
        api.MapPost("/goals", (GoalInput input) => store.Write(w =>
        {
            var goal = w.Add(w.Goals, new Goal { Id = World.NewId("g-"), Status = "Active" });
            Apply(goal, input);
            return new { goal.Id };
        }));
        api.MapPut("/goals/{id}", (string id, GoalInput input) => store.Write(w =>
        {
            var goal = w.Goal(id);
            if (goal.Status == "Archived") throw new Invalid("status", "An archived goal can't be edited.");
            if (input.Version != goal.Version) throw new Stale(goal);
            Apply(goal, input);
            goal.Version++;
            return new { goal.Id };
        }));
        api.MapPut("/goals/{id}/status", (string id, StatusInput input) => store.Write(w =>
        {
            var goal = w.Goal(id);
            if (input.Version != goal.Version) throw new Stale(goal);
            if (goal.Status == "Archived" || input.Status is not ("Active" or "Paused" or "Archived"))
                throw new Invalid("status", "Choose Active, Paused or Archived for a goal that isn't archived.");
            goal.Status = input.Status;
            goal.Version++;
            return new { goal.Id };
        }));
        api.MapPost("/goals/{id}/check-ins", (string id, CheckInInput input) => store.Write(w =>
        {
            var goal = w.Goal(id);
            new Checks().Require(goal.Status != "Archived", "goal", "An archived goal takes no check-ins.")
                .Require(string.IsNullOrEmpty(input.Measured) || Validation.Date(input.Measured), "measured", "Enter a date.")
                .Require(string.IsNullOrEmpty(input.Measured) || string.CompareOrdinal(input.Measured, w.Now.AddDays(1).ToString("yyyy-MM-dd")) <= 0,
                    "measured", "A check-in can't be measured in the future.")
                .Optional(input.Note, "note").ThrowIfAny();
            var time = string.IsNullOrEmpty(input.Measured) || input.Measured == w.Now.ToString("yyyy-MM-dd") ? w.Now
                : DateTimeOffset.Parse(input.Measured + "T12:00:00Z");
            var check = w.Add(w.CheckIns, new CheckIn { GoalId = id, Value = input.Value, Note = input.Note, Time = time });
            return new { check.GoalId };
        }));

        api.MapPost("/milestones", (ContainerInput input) => store.Write(w =>
        {
            var milestone = w.Add(w.Milestones, new Milestone { Id = World.NewId("m-") });
            Apply(w, milestone, input);
            return new { milestone.Id };
        }));
        api.MapPut("/milestones/{id}", (string id, ContainerInput input) => store.Write(w =>
        {
            var milestone = w.Milestones.Find(m => m.Id == id) ?? throw new Missing("The milestone");
            if (input.Version != milestone.Version) throw new Stale(milestone);
            Apply(w, milestone, input);
            milestone.Version++;
            return new { milestone.Id };
        }));
        api.MapDelete("/milestones/{id}", (string id, bool? confirmed) => store.Write(w =>
        {
            var milestone = w.Milestones.Find(m => m.Id == id) ?? throw new Missing("The milestone");
            var features = w.Features.Where(f => f.MilestoneId == id).ToList();
            var items = w.Items.Where(i => i.MilestoneId == id || features.Any(f => f.Id == i.FeatureId)).ToList();
            if (items.Count > 0 && confirmed != true)
                throw new Invalid("confirmed", $"Confirm: {items.Count} work item(s) move to the inbox.");
            foreach (var item in items)
            {
                item.GoalId = item.MilestoneId = item.FeatureId = null;
                item.Ready = item.Approved = false;
                item.Version++;
                w.Note(item.Id, $"Moved to the inbox when milestone “{milestone.Title}” was removed");
            }
            foreach (var feature in features) w.Remove(w.Features, feature);
            w.Remove(w.Milestones, milestone);
            return new { moved = items.Count };
        }));
        api.MapPost("/features", (ContainerInput input) => store.Write(w =>
        {
            var parent = w.Milestones.Find(m => m.Id == input.MilestoneId);
            new Checks().Text(input.Title, "title", "a title")
                .Require(parent != null, "milestoneId", "Choose a milestone.")
                .Optional(input.Project, "project", 200).Repository(input.Repository, input.Ref).ThrowIfAny();
            var feature = w.Add(w.Features, new Feature
            {
                Id = World.NewId("f-"), MilestoneId = parent!.Id, Title = input.Title!.Trim(), Project = input.Project ?? "",
                Repository = input.Repository ?? "", Ref = input.Ref ?? "",
            });
            return new { feature.Id };
        }));

        api.MapPost("/ideas", (IdeaInput input) => store.Write(w =>
        {
            new Checks().Text(input.Title, "title", "a title").ThrowIfAny();
            var item = w.Add(w.Items, new WorkItem
            {
                Id = World.NewId("w-"), Title = input.Title!.Trim(), Horizon = "Later",
                Position = w.Items.Count == 0 ? 0 : w.Items.Max(i => i.Position) + 1,
            });
            w.Note(item.Id, "Captured in the inbox");
            return new { item.Id };
        }));

        api.MapPost("/work", (WorkInput input) => store.Write(w =>
        {
            var item = new WorkItem { Id = World.NewId("w-"), Position = w.Items.Count == 0 ? 0 : w.Items.Max(i => i.Position) + 1 };
            Apply(w, item, input);
            w.Add(w.Items, item);
            w.Note(item.Id, "Created");
            return new { item.Id };
        }));
        api.MapPut("/work/{id}", (string id, WorkInput input) => store.Write(w =>
        {
            var item = w.Item(id);
            if (item.ClosedAt != null) throw new Invalid("item", "Closed work can't be edited.");
            if (input.Version != item.Version) throw new Stale(item);
            var bound = Envelope.Bound(item);
            var inbox = item.GoalId == null && item.MilestoneId == null && item.FeatureId == null;
            var ready = item.Ready;
            Apply(w, item, input);
            item.Version++;
            if (item.Approved && (Envelope.Bound(item) != bound || !item.Ready))
            {
                item.Approved = false;
                item.ApprovedAt = null;
                w.Audit(null, "guizzo", "Approval removed for " + item.Id, "The approved request changed");
                w.Note(item.Id, "Approval removed because the request changed");
            }
            item.Declined = false;
            item.DeferUntil = null;
            w.Note(item.Id, inbox && (item.GoalId ?? item.MilestoneId ?? item.FeatureId) != null ? "Linked from the inbox"
                : ready != item.Ready ? item.Ready ? "Marked ready" : "Returned to draft" : "Edited");
            return new { item.Id };
        }));
        api.MapPost("/work/{id}/approval", (string id, VersionInput input) => store.Write(w =>
        {
            var item = w.Item(id);
            if (input.Version != item.Version) throw new Stale(item);
            if (!item.Ready) throw new Invalid("ready", "Mark the item Ready before approving it.");
            item.Approved = true;
            item.ApprovedAt = w.Now;
            item.Version++;
            w.Audit(null, "owner", "Approved " + item.Id, Envelope.Bound(item)[..12]);
            w.Note(item.Id, "Approved by you");
            return new { item.Id };
        }));
        api.MapDelete("/work/{id}/approval", (string id) => store.Write(w =>
        {
            var item = w.Item(id);
            item.Approved = false;
            item.ApprovedAt = null;
            item.Version++;
            w.Audit(null, "owner", "Approval removed for " + item.Id, "Removed by the owner");
            w.Note(item.Id, "Approval removed by you");
            return new { item.Id };
        }));
        api.MapPost("/work/{id}/move", (string id, MoveInput input) => store.Write(w =>
        {
            var list = w.Items.OrderBy(i => i.Position).ThenBy(i => i.Id, StringComparer.Ordinal).ToList();
            var item = w.Item(id);
            var index = list.IndexOf(item);
            list.RemoveAt(index);
            var target = input.Before != null ? list.FindIndex(i => i.Id == input.Before)
                : input.Direction == "up" ? Math.Max(0, index - 1) : input.Direction == "down" ? Math.Min(list.Count, index + 1) : -1;
            if (target < 0) throw new Invalid("direction", "Choose where to move the item.");
            list.Insert(target, item);
            for (var i = 0; i < list.Count; i++) list[i].Position = i;
            return new { item.Id };
        }));
        api.MapPut("/work/{id}/horizon", (string id, HorizonInput input) => store.Write(w =>
        {
            var item = w.Item(id);
            if (input.Horizon is not ("Now" or "Next" or "Later")) throw new Invalid("horizon", "Choose Now, Next or Later.");
            if (input.Horizon == "Now" && Ranking.Build(w).Find(p => p.ItemId == id) is { Constraint: 1 or 2 } blocked)
                throw new Invalid("horizon", "Not saved. " + blocked.Reason);
            item.Horizon = input.Horizon;
            item.Version++;
            w.Note(item.Id, "Moved to " + input.Horizon);
            return new { item.Id };
        }));
        api.MapPut("/work/{id}/preference", (string id, PreferenceInput input) => store.Write(w =>
        {
            var item = w.Item(id);
            new Checks().Require(input.Mode is "pin" or "defer" or "decline" or "restore", "mode", "Choose pin, defer, decline or restore.")
                .Require(input.Mode != "defer" || input.Until > w.Now, "until", "Choose a future time.").ThrowIfAny();
            if (input.Mode == "pin")
                foreach (var other in w.Items.Where(i => i.Pinned)) other.Pinned = false;
            item.Pinned = input.Mode == "pin";
            item.Declined = input.Mode == "decline";
            item.DeferUntil = input.Mode == "defer" ? input.Until!.Value.ToUniversalTime() : null;
            item.Version++;
            w.Note(item.Id, input.Mode switch { "pin" => "Pinned first by you", "defer" => "Deferred", "decline" => "Declined", _ => "Restored" });
            return new { item.Id };
        }));
    }

    static void Apply(Goal goal, GoalInput input)
    {
        var checks = new Checks().Text(input.Title, "title", "a title")
            .Require(input.Priority is >= 1 and <= 5, "priority", "Choose a priority from 1 to 5.")
            .Require(Validation.Date(input.Date), "date", "Choose a target date.")
            .Text(input.Metric, "metric", "an outcome metric")
            .Text(input.Unit, "unit", "a unit", 40)
            .Require(input.Direction is "Increase" or "Decrease", "direction", "Choose whether higher or lower is better.")
            .Require(input.Target != input.Baseline, "target", "The target must differ from the baseline.");
        if (input.Target != input.Baseline)
            checks.Require((input.Target > input.Baseline) == (input.Direction == "Increase"), "direction", "The direction doesn't match the baseline and target.");
        checks.ThrowIfAny();
        (goal.Title, goal.Priority, goal.Date, goal.Metric, goal.Unit, goal.Direction, goal.Baseline, goal.Target) =
            (input.Title!.Trim(), input.Priority, input.Date!, input.Metric!.Trim(), input.Unit!.Trim(), input.Direction!, input.Baseline, input.Target);
    }

    static void Apply(World world, Milestone milestone, ContainerInput input)
    {
        new Checks().Text(input.Title, "title", "a title")
            .Require(world.Goals.Any(g => g.Id == input.GoalId && g.Status != "Archived"), "goalId", "Choose a goal.")
            .Optional(input.Project, "project", 200).Repository(input.Repository, input.Ref).ThrowIfAny();
        (milestone.GoalId, milestone.Title, milestone.Project, milestone.Repository, milestone.Ref) =
            (input.GoalId!, input.Title!.Trim(), input.Project ?? "", input.Repository ?? "", input.Ref ?? "");
    }

    public static void Apply(World world, WorkItem item, WorkInput input)
    {
        var feature = world.Features.Find(f => f.Id == input.FeatureId);
        var milestone = world.Milestones.Find(m => m.Id == (feature?.MilestoneId ?? input.MilestoneId));
        var goalId = milestone?.GoalId ?? (string.IsNullOrEmpty(input.GoalId) ? null : input.GoalId);
        var checks = (input.Checks ?? []).Select(c => c.Trim()).Where(c => c != "").ToList();
        var providers = (input.Providers ?? []).Distinct().ToList();
        var estimates = input.Estimates ?? [];
        var dependencies = (input.Dependencies ?? []).Distinct().ToList();
        var validation = new Checks().Text(input.Title, "title", "a title")
            .Optional(input.Prompt, "prompt", 65536)
            .Require(string.IsNullOrEmpty(input.FeatureId) || feature != null, "featureId", "Unknown feature.")
            .Require(string.IsNullOrEmpty(input.MilestoneId) || milestone != null, "milestoneId", "Unknown milestone.")
            .Require(goalId == null || world.Goals.Any(g => g.Id == goalId), "goalId", "Unknown goal.")
            .Require(input.Contribution is null or >= 0 and <= 3, "contribution", "Contribution is 0 to 3.")
            .Require(input.Value is null or >= 1 and <= 5, "value", "Value is 1 to 5.")
            .Require(input.Effort is null or 1 or 2 or 3 or 5 or 8, "effort", "Effort is 1, 2, 3, 5 or 8.")
            .Require(providers.All(Capacity.Providers.All.Contains), "providers", "Unknown provider.")
            .Require(estimates.All(e => Capacity.Providers.All.Contains(e.Provider) && Capacity.Providers.Units.Contains(e.Unit) && e.Amount > 0),
                "estimates", "Each estimate needs a provider, a unit and an amount above 0.")
            .Require(checks.Count <= 20 && checks.All(c => c.Length <= 500), "checks", "Use up to 20 checks of 500 characters.")
            .Require(dependencies.All(d => d == item.Id || world.Items.Any(i => i.Id == d)), "dependencies", "Unknown dependency.")
            .Require(input.Kind is null or "test" or "code" or "docs" or "review", "kind", "Choose code, test, docs or review.")
            .Require(input.TimeLimitSeconds is null or >= 60 and <= 86400, "timeLimitSeconds", "The time limit is 60 to 86,400 seconds.")
            .Require(input.CostLimit is null or >= 0, "costLimit", "The cost limit can't be negative.")
            .Require(input.Horizon is null or "Now" or "Next" or "Later", "horizon", "Choose Now, Next or Later.")
            .Require(string.IsNullOrEmpty(input.Due) || Validation.Date(input.Due), "due", "Enter a date.")
            .Optional(input.Project, "project", 200)
            .Repository(input.Repository, input.Ref);
        if (input.Ready)
            validation.Require(input.Contribution != null, "contribution", "Ready needs a contribution.")
                .Require(input.Value != null, "value", "Ready needs a value.")
                .Require(input.Effort != null, "effort", "Ready needs an effort.")
                .Require(checks.Count > 0, "checks", "Ready needs an acceptance check.");
        validation.ThrowIfAny();
        if (Cycle(world, item.Id, input.Title!.Trim(), dependencies) is { } cycle)
            throw new Invalid("dependencies", "Cycle: " + cycle);

        item.Title = input.Title!.Trim();
        item.Prompt = input.Prompt?.Trim() ?? "";
        item.Kind = input.Kind ?? "code";
        (item.GoalId, item.MilestoneId, item.FeatureId) = (goalId, milestone?.Id, feature?.Id);
        (item.Contribution, item.Value, item.Effort, item.Ready) = (input.Contribution, input.Value, input.Effort, input.Ready);
        item.Checks = [.. checks.Select(c => item.Checks.FirstOrDefault(old => old.Text == c) ?? new AcceptanceCheck { Text = c })];
        (item.Dependencies, item.Providers, item.Estimates) = (dependencies, providers, estimates);
        (item.Project, item.Repository, item.Ref) = (input.Project ?? "", input.Repository ?? "", input.Ref ?? "");
        item.TimeLimitSeconds = input.TimeLimitSeconds ?? 1800;
        item.CostLimit = input.CostLimit;
        item.Publish = input.Publish;
        item.Horizon = input.Horizon ?? "Next";
        item.Due = string.IsNullOrEmpty(input.Due) ? null : input.Due;
    }

    /// <summary>The titles along a cycle that these dependencies would create, or null.</summary>
    public static string? Cycle(World world, string id, string title, List<string> dependencies)
    {
        var path = new List<string> { title };
        var seen = new HashSet<string>();
        bool Visit(string next)
        {
            if (next == id) return true;
            if (!seen.Add(next) || world.Items.Find(i => i.Id == next) is not { } item) return false;
            path.Add(item.Title);
            if (item.Dependencies.Any(Visit)) return true;
            path.RemoveAt(path.Count - 1);
            return false;
        }
        return dependencies.Any(Visit) ? string.Join(" → ", path.Append(title)) : null;
    }
}
