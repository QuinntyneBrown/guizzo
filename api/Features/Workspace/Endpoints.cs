using System.Text.Json;
using Guizzo.Data;
using Guizzo.Features.Capacity;
using Guizzo.Features.Execution;
using Guizzo.Features.Planning;
using Guizzo.Features.Review;
using Guizzo.Shared;

namespace Guizzo.Features.Workspace;

public record PlanningSettings(List<string>? Providers, int Concurrency, int MaxTimeSeconds, decimal MaxCost, int FreshHours);
public record ZoneInput(string? Zone);
public record ConnectionInput(string? Address, string? Authority, string? CallbackUrl, string? CallbackSecret);
public record TokenInput(string? Token);

public static class WorkspaceEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store, Tutti tutti, Secrets secrets, Func<string?> plannerError)
    {
        // Serialised while the data is open, because the view reads lazily.
        api.MapGet("/workspace", () => store.Read(w => JsonSerializer.SerializeToElement(Snapshot(w, tutti, plannerError()), Json.Options)));

        api.MapPost("/sample", () => store.Write(w => { Sample.Load(w); return new { sample = true }; }));
        api.MapDelete("/sample", () => store.Write(w => { Sample.Remove(w); return new { sample = false }; }));

        api.MapPut("/settings/planning", (PlanningSettings input) => store.Write(w =>
        {
            new Checks().Require(input.Providers != null && input.Providers.All(Providers.All.Contains), "providers", "Choose known providers.")
                .Require(input.Concurrency is >= 1 and <= 10, "concurrency", "Enter 1 to 10 jobs at a time.")
                .Require(input.MaxTimeSeconds is >= 60 and <= 86400, "maxTimeSeconds", "Enter 60 to 86,400 seconds.")
                .Require(input.MaxCost >= 0, "maxCost", "The cost limit can't be negative.")
                .Require(input.FreshHours is >= 1 and <= 8760, "freshHours", "Enter 1 to 8,760 hours.").ThrowIfAny();
            w.Set("providers", input.Providers!);
            w.Set("limits", new Limits(input.Concurrency, input.MaxTimeSeconds, input.MaxCost));
            w.Set("freshHours", input.FreshHours);
            w.Audit(null, "owner", "Limits changed", $"{input.Concurrency} job(s), {input.MaxTimeSeconds} s, {input.FreshHours} h fresh");
            return new { saved = true };
        }));
        api.MapPut("/settings/zone", (ZoneInput input) => store.Write(w =>
        {
            new Checks().Require(input.Zone != null && TimeZoneInfo.TryFindSystemTimeZoneById(input.Zone, out _), "zone", "Unknown time zone.").ThrowIfAny();
            w.Set("zone", input.Zone!);
            return new { saved = true };
        }));
        api.MapPut("/settings/connection", (ConnectionInput input) =>
        {
            var address = input.Address?.Trim() ?? "";
            var authority = input.Authority?.Trim() ?? "";
            var callback = input.CallbackUrl?.Trim() ?? "";
            var checks = new Checks()
                .Require(address == "" || Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.UserInfo == ""
                    && uri.PathAndQuery == "/" && uri.Fragment == "", "address", "Enter an HTTPS address such as https://tutti.local:7443.")
                .Require(authority == "" || Execution.Tutti.Load(authority) != null, "authority", "Choose Tutti's certificate authority file.")
                .Require(callback == "" || Uri.TryCreate(callback, UriKind.Absolute, out var back) && back.Scheme is "http" or "https" && back.UserInfo == "",
                    "callbackUrl", "Enter the callback address, or leave it empty.");
            checks.Require(callback == "" || input.CallbackSecret is { Length: >= 16 and <= 256 } || secrets.CallbackSecret != "",
                "callbackSecret", "Enter a callback secret of 16 to 256 characters.").ThrowIfAny();
            if (input.CallbackSecret is { Length: >= 16 and <= 256 } secret) secrets.CallbackSecret = secret;
            store.Write(w =>
            {
                w.Set("connection", new ConnectionSettings(address, authority));
                w.Set("callbackUrl", callback);
                w.Set("connectionState", new ConnectionState() with { AuthStopped = w.Get("connectionState", new ConnectionState()).AuthStopped });
                w.Audit(null, "owner", "Tutti connection changed", address == "" ? "Cleared" : address);
            });
            tutti.Forget();
            return new { saved = true };
        });
        api.MapPut("/settings/token", (TokenInput input) =>
        {
            var token = input.Token?.Trim() ?? "";
            new Checks().Require(token.Length is > 0 and <= 4096 && !token.Any(c => char.IsWhiteSpace(c) || char.IsControl(c)), "token",
                "Paste the client token.").ThrowIfAny();
            secrets.Replace(token);
            tutti.Forget();
            store.Write(w => w.Audit(null, "owner", "Tutti token replaced", "Stored on the server"));
            return new { tokenSet = true };
        });
        api.MapDelete("/settings/token", () =>
        {
            secrets.Remove();
            tutti.Forget();
            store.Write(w => w.Audit(null, "owner", "Tutti token removed", "Removed from the server"));
            return new { tokenSet = tutti.TokenSet };
        });
        api.MapPost("/connection/test", async () =>
        {
            if (!store.Read(tutti.Configured)) throw new Invalid("connection", "Enter the Tutti address and token first.");
            var answer = await tutti.Send(HttpMethod.Get, "api/client", probe: true);
            return store.Read(w =>
            {
                var state = w.Get("connectionState", new ConnectionState());
                var name = answer?.Ok == true ? answer.Read<ClientIdentity>()?.Name : null;
                return new
                {
                    ok = name != null,
                    clientName = name,
                    failure = name != null ? null : answer == null
                        ? tutti.Halted(w) ?? "Tutti could not be reached over a trusted connection." : $"Tutti answered {(int)answer.Status}.",
                    remedy = name != null ? null : state.Remedy ?? "Check the address, certificate authority and token.",
                };
            });
        });
    }

    record ClientIdentity(string? Name);

    static object Snapshot(World w, Tutti tutti, string? plannerError)
    {
        var plan = Ranking.Build(w);
        var next = Outlook.Next(w, plan);
        var (week, from, to) = ReviewEndpoints.Week(w, null);
        var state = w.Get("connectionState", new ConnectionState());
        var access = w.Get("access", new AccessSettings());
        var runs = w.Db.WorkflowRuns.ToList().OrderByDescending(r => r.StartedAt).Take(20);
        var history = w.Db.History.OrderByDescending(h => h.Id).Take(1000).ToList();
        return new
        {
            now = w.Now,
            revision = w.Get("revision", 0L),
            zone = w.Get("zone", ""),
            sample = Sample.Present(w),
            goals = w.Goals.OrderBy(g => g.Priority).ThenBy(g => g.Id, StringComparer.Ordinal).Select(g =>
            {
                var checks = w.CheckIns.Where(c => c.GoalId == g.Id).OrderBy(c => c.Time).ThenBy(c => c.Id).ToList();
                return new
                {
                    g.Id, g.Title, g.Priority, g.Date, g.Metric, g.Unit, g.Direction, g.Baseline, g.Target, g.Status, g.Version, g.Sample,
                    latest = checks.LastOrDefault(),
                    progress = checks.Count == 0 || g.Target == g.Baseline ? (decimal?)null
                        : Math.Round(100 * (checks[^1].Value - g.Baseline) / (g.Target - g.Baseline), 1),
                    checkIns = checks,
                };
            }),
            milestones = w.Milestones,
            features = w.Features,
            items = w.Items.OrderBy(i => i.Position).ThenBy(i => i.Id, StringComparer.Ordinal),
            history,
            providers = Providers.Describe(),
            accounts = w.Accounts,
            windows = w.Windows.Select(x =>
            {
                var balance = Balance.Of(w, x);
                return new
                {
                    x.Id, x.AccountId, x.Label, x.Unit, x.Currency, x.Allowance, x.Reserve, x.Zone, x.RenewHours, x.PeriodStart, x.Reset, x.Version, x.Sample,
                    balance,
                    observations = w.Observations.Where(o => o.WindowId == x.Id).OrderByDescending(o => o.At).ThenByDescending(o => o.Id).Take(50),
                    periods = w.Db.Periods.Where(p => p.WindowId == x.Id).ToList().OrderByDescending(p => p.End).Take(50),
                };
            }),
            calibrations = w.Calibrations,
            usage = w.Usages.OrderByDescending(u => u.At).Take(200),
            reservations = w.Reservations.Where(r => !r.Released),
            blocks = w.Blocks,
            dispatches = w.Dispatches.Where(d => d.Status != "preview").OrderByDescending(d => d.CreatedAt).Select(ExecutionEndpoints.View),
            cancelAdvised = Queue.Advised(w),
            plan = new
            {
                placements = plan,
                next,
                explanation = Outlook.Explain(w, plan, next.ItemId ?? plan.Find(p => p.Scheduled)?.ItemId),
                slipping = Outlook.Slipping(w, plan),
                noFit = Outlook.WhenNothingFits(w, plan),
                forecasts = Outlook.Forecasts(w, plan),
            },
            measures = new { week, alignment = Measures.Alignment(w, from, to), efficiency = Measures.Current(w) },
            connection = new
            {
                configured = tutti.Configured(w),
                address = tutti.Settings(w).Address,
                authority = tutti.Settings(w).Authority,
                callbackUrl = w.Get("callbackUrl", ""),
                destination = tutti.Destination(w),
                tokenSet = tutti.TokenSet,
                halted = tutti.Configured(w) ? tutti.Halted(w) : null,
                state.LastContact,
                state.Remedy,
                unreachable = tutti.Configured(w) && state.Unreachable,
            },
            settings = new
            {
                providers = w.Get("providers", Providers.All),
                limits = w.Get("limits", new Limits()),
                freshHours = Balance.FreshHours(w),
                stopped = w.Get("stopped", false),
                queue = w.Get("queue", new QueueSettings()),
                access = new { access.Enabled, passphraseSet = access.PassphraseHash != "", access.Certificate, access.CertificateKey, access.Host, access.Port },
            },
            workflowRuns = runs.Select(r => new { r.Id, r.WorkflowId, r.Title, r.Status, r.Steps, r.StartedAt }),
            plannerError,
        };
    }
}
