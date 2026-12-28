using System.Text.Json;
using Guizzo.Data;
using Guizzo.Features.Execution;
using Guizzo.Features.Roadmap;
using Guizzo.Shared;

namespace Guizzo.Features.Assistance;

// Unknown properties are refused by the API, so a proposal can't carry approvals, limits, capacity or dispatch instructions.
public record NewMilestone(string? Title, string? GoalId);
public record NewWork(string? Title, string? Prompt, string? GoalId, string? MilestoneId, List<string>? Checks);
public record Edit(string? ItemId, string? Title, string? Prompt, List<string>? Checks);
public record Proposal(List<NewMilestone>? Milestones, List<NewWork>? Work, List<Edit>? Edits);
public record Previous(string ItemId, string Title, string Prompt, List<AcceptanceCheck> Checks);
public record Inverse(List<string> Milestones, List<string> Work, List<Previous> Edits);

public static class AssistanceEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store)
    {
        api.MapPost("/proposals/apply", (Proposal proposal) => store.Write(w =>
        {
            var inverse = new Inverse([], [], []);
            var position = w.Items.Count == 0 ? 0 : w.Items.Max(i => i.Position) + 1;
            foreach (var entry in proposal.Milestones ?? [])
            {
                new Checks().Text(entry.Title, "title", "a milestone title")
                    .Require(w.Goals.Any(g => g.Id == entry.GoalId && g.Status != "Archived"), "goalId", "Choose a goal.").ThrowIfAny();
                var milestone = w.Add(w.Milestones, new Milestone { Id = World.NewId("m-"), GoalId = entry.GoalId!, Title = entry.Title!.Trim() });
                inverse.Milestones.Add(milestone.Id);
            }
            foreach (var entry in proposal.Work ?? [])
            {
                var item = new WorkItem { Id = World.NewId("w-"), Position = position++ };
                RoadmapEndpoints.Apply(w, item, new WorkInput(entry.Title, entry.Prompt, null, entry.GoalId, entry.MilestoneId, null,
                    null, null, null, false, entry.Checks, null, null, null, null, null, null, null, null, false, "Next", null, null));
                w.Add(w.Items, item);
                w.Note(item.Id, "Added from a proposal you applied");
                inverse.Work.Add(item.Id);
            }
            foreach (var edit in proposal.Edits ?? [])
            {
                var item = w.Item(edit.ItemId ?? "");
                if (item.ClosedAt != null) throw new Invalid("item", "Closed work can't be edited.");
                var bound = Envelope.Bound(item);
                new Checks().Require(edit.Title == null || edit.Title.Trim().Length is > 0 and <= 200, "title", "Enter a title of up to 200 characters.")
                    .Optional(edit.Prompt, "prompt", 65536)
                    .Require(edit.Checks == null || edit.Checks.Count <= 20 && edit.Checks.All(c => c.Trim().Length is > 0 and <= 500),
                        "checks", "Use up to 20 checks of 500 characters.").ThrowIfAny();
                inverse.Edits.Add(new(item.Id, item.Title, item.Prompt, item.Checks));
                item.Title = edit.Title?.Trim() ?? item.Title;
                item.Prompt = edit.Prompt?.Trim() ?? item.Prompt;
                if (edit.Checks != null) item.Checks = [.. edit.Checks.Select(c => new AcceptanceCheck { Text = c.Trim() })];
                item.Version++;
                if (Envelope.Bound(item) != bound || edit.Checks != null)
                {
                    item.Approved = false;
                    item.ApprovedAt = null;
                }
                w.Note(item.Id, "Changed by a proposal you applied");
            }
            var change = new ChangeSet
            {
                Id = World.NewId("p-"), At = w.Now, Applied = JsonSerializer.Serialize(proposal, Json.Options),
                Inverse = JsonSerializer.Serialize(inverse, Json.Options),
            };
            w.Db.Add(change);
            return new { change.Id };
        }));
        api.MapPost("/proposals/{id}/undo", (string id) => store.Write(w =>
        {
            var change = w.Db.ChangeSets.Find(id) ?? throw new Missing("The change");
            if (change.Undone) throw new Invalid("change", "This change was already undone.");
            var inverse = JsonSerializer.Deserialize<Inverse>(change.Inverse, Json.Options)!;
            foreach (var added in inverse.Work)
                if (w.Items.Find(i => i.Id == added) is { } item)
                {
                    if (w.Dispatches.Any(d => d.ItemId == added)) throw new Invalid("change", "Work from this proposal was already sent.");
                    w.Remove(w.Items, item);
                }
            foreach (var added in inverse.Milestones)
                if (w.Milestones.Find(m => m.Id == added) is { } milestone) w.Remove(w.Milestones, milestone);
            foreach (var previous in inverse.Edits)
                if (w.Items.Find(i => i.Id == previous.ItemId) is { } item)
                {
                    (item.Title, item.Prompt, item.Checks) = (previous.Title, previous.Prompt, previous.Checks);
                    item.Approved = false;
                    item.ApprovedAt = null;
                    item.Version++;
                    w.Note(item.Id, "Proposal undone");
                }
            change.Undone = true;
            return new { change.Id };
        }));
    }
}
