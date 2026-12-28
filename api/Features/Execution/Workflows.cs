using System.Text.Json;
using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record WorkflowParameter(string Name, bool Required);
public record Workflow(string Id, string Title, List<WorkflowParameter> Parameters);
public record WorkflowStart(Dictionary<string, string>? Parameters, bool Accepted);
public record RunReceipt(string? RunId, string? Status);
public record RunStep(int Step, string Title, string Kind, string Status);
public record RunRead(string Id, string Status, bool Finished, List<RunStep>? Steps);

/// <summary>Saved workflows that Tutti allows this client to start, by hand only.</summary>
public class Workflows(Store store, Tutti tutti)
{
    public async Task<List<Workflow>?> Allowed()
    {
        var answer = await tutti.Send(HttpMethod.Get, "api/client/workflows");
        return answer?.Ok == true ? answer.Read<List<Workflow>>() : null;
    }

    public async Task<object> Start(string id, WorkflowStart input)
    {
        var workflow = (await Allowed())?.Find(w => w.Id == id) ?? throw new Invalid("workflow", "Tutti doesn't allow this workflow now.");
        var parameters = input.Parameters ?? [];
        var checks = new Checks().Require(input.Accepted, "accepted",
            "Accept that provider and usage are unknown and that Guizzo can't stop or approve this run.");
        foreach (var parameter in workflow.Parameters.Where(p => p.Required))
            checks.Require(parameters.GetValueOrDefault(parameter.Name) is { Length: > 0 }, parameter.Name, $"Enter {parameter.Name}.");
        checks.Require(parameters.Keys.All(k => workflow.Parameters.Any(p => p.Name == k)), "parameters", "Unknown parameter.").ThrowIfAny();

        var key = World.NewId("gz-r-");
        var body = JsonSerializer.Serialize(new { parameters }, Json.Options);
        var run = store.Write(w =>
        {
            if (w.Get("stopped", false)) throw new Invalid("workflow", "Dispatch is stopped. Resume it to start a workflow.");
            var added = new WorkflowRun
            {
                Id = key, WorkflowId = id, Title = workflow.Title, Parameters = body, Status = "Starting", StartedAt = w.Now,
            };
            w.Db.Add(added);
            w.Audit(null, "owner", "Workflow approved: " + workflow.Title, key);
            return added.Id;
        });
        var answer = await tutti.Send(HttpMethod.Post, $"api/client/workflows/{id}/runs", body, key);
        var receipt = answer?.Ok == true ? answer.Read<RunReceipt>() : null;
        store.Write(w =>
        {
            var stored = w.Db.WorkflowRuns.Find(run)!;
            stored.RunId = receipt?.RunId;
            stored.Status = receipt?.Status ?? (answer == null ? "Unknown: no answer from Tutti" : "Refused by Tutti");
            w.Audit(null, "tutti", "Workflow start answered", stored.Status);
        });
        return new { id = run, started = receipt?.RunId != null };
    }

    public async Task Pass()
    {
        var open = store.Read(w => w.Db.WorkflowRuns.Where(r => r.RunId != null)
            .ToList().Where(r => r.Status is not ("Succeeded" or "Failed" or "Cancelled")).Select(r => (r.Id, r.RunId)).ToList());
        foreach (var (id, runId) in open)
        {
            if (!Guid.TryParse(runId, out _)) continue;
            var answer = await tutti.Send(HttpMethod.Get, "api/client/runs/" + runId);
            if (answer?.Ok != true || answer.Read<RunRead>() is not { Status: not null } read) continue;
            store.Write(w =>
            {
                var run = w.Db.WorkflowRuns.Find(id)!;
                run.Status = read.Status;
                run.Steps = JsonSerializer.Serialize(read.Steps ?? [], Json.Options);
            });
        }
    }
}
