using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Capacity;

public record AccountInput(string? Provider, string? Label);
public record ConfirmationInput(bool Confirmed);
public record WindowInput(
    string? AccountId, string? Label, string? Unit, string? Currency, decimal? Allowance, decimal Reserve, string? Zone,
    int RenewHours, DateTimeOffset? Reset, decimal? Remaining, int? Version);
public record ObservationInput(decimal? Remaining);
public record CalibrationInput(string? Provider, string? FromUnit, string? ToUnit, decimal Factor);
public record UsageInput(decimal Amount);

public static class CapacityEndpoints
{
    public static void Map(IEndpointRouteBuilder api, Store store)
    {
        api.MapPost("/accounts", (AccountInput input) => store.Write(w =>
        {
            var account = AddAccount(w, input.Provider, input.Label);
            return new { account.Id };
        }));
        api.MapPut("/accounts/{id}/confirmation", (string id, ConfirmationInput input) => store.Write(w =>
        {
            var account = w.Account(id);
            if (input.Confirmed)
                foreach (var other in w.Accounts.Where(a => a.Provider == account.Provider)) other.Confirmed = false;
            account.Confirmed = input.Confirmed;
            return new { account.Id };
        }));
        api.MapPost("/windows", (WindowInput input) => store.Write(w =>
        {
            var window = new Window { Id = World.NewId("c-"), AccountId = input.AccountId ?? "" };
            Apply(w, window, input);
            window.PeriodStart = w.Now;
            w.Add(w.Windows, window);
            if (input.Remaining != null) Observe(w, window, input.Remaining.Value);
            return new { window.Id };
        }));
        api.MapPut("/windows/{id}", (string id, WindowInput input) => store.Write(w =>
        {
            var window = w.Window(id);
            if (input.Version != window.Version) throw new Stale(window);
            var unit = window.Unit;
            Apply(w, window, input);
            window.Version++;
            if (input.Remaining != null) Observe(w, window, input.Remaining.Value);
            else if (unit != window.Unit)
                w.Add(w.Observations, new Observation
                {
                    WindowId = id, PeriodStart = window.PeriodStart, Unit = window.Unit, At = w.Now, Zone = window.Zone, Reset = window.Reset,
                });
            return new { window.Id };
        }));
        api.MapPost("/windows/{id}/observations", (string id, ObservationInput input) => store.Write(w =>
        {
            var window = w.Window(id);
            Observe(w, window, input.Remaining);
            window.Version++;
            foreach (var block in w.Blocks.Where(b => b.Provider == w.Account(window.AccountId).Provider).ToList()) w.Remove(w.Blocks, block);
            return new { window.Id };
        }));
        api.MapPost("/calibrations", (CalibrationInput input) => store.Write(w =>
        {
            new Checks().Require(Providers.All.Contains(input.Provider), "provider", "Choose a provider.")
                .Require(Providers.Units.Contains(input.FromUnit) || input.FromUnit == "turns", "fromUnit", "Choose the unit to convert from.")
                .Require(Providers.Units.Contains(input.ToUnit) && input.ToUnit != input.FromUnit, "toUnit", "Choose a different unit to convert to.")
                .Require(input.Factor > 0, "factor", "Enter a factor above 0.").ThrowIfAny();
            var calibration = new Calibration
            {
                Id = World.NewId("k-"), Provider = input.Provider!, FromUnit = input.FromUnit!, ToUnit = input.ToUnit!, Factor = input.Factor, At = w.Now,
            };
            w.Add(w.Calibrations, calibration);
            return new { calibration.Id };
        }));
        api.MapPut("/usage/{id:int}", (int id, UsageInput input) => store.Write(w =>
        {
            var old = w.Usages.Find(u => u.Id == id && !u.Superseded) ?? throw new Missing("The usage entry");
            new Checks().Require(input.Amount >= 0, "amount", "Enter an amount of 0 or more.").ThrowIfAny();
            Replace(w, old, input.Amount, old.PeriodStart, old.ObservationId);
            w.Audit(old.DispatchId, "owner", "Usage corrected", $"{old.Amount:0.##} → {input.Amount:0.##} {old.Unit}");
            return new { old.DispatchId };
        }));
        api.MapPost("/usage/{id:int}/move", (int id) => store.Write(w =>
        {
            var old = w.Usages.Find(u => u.Id == id && !u.Superseded) ?? throw new Missing("The usage entry");
            var window = w.Window(old.WindowId);
            if (old.PeriodStart == window.PeriodStart) throw new Invalid("usage", "This usage is already in the current period.");
            var reading = w.Observations.Where(o => o.WindowId == window.Id && o.PeriodStart == window.PeriodStart).OrderBy(o => o.At).LastOrDefault();
            Replace(w, old, old.Amount, window.PeriodStart, reading?.Id ?? 0);
            w.Audit(old.DispatchId, "owner", "Usage moved", "To the period starting " + window.PeriodStart.ToString("u"));
            return new { old.DispatchId };
        }));
    }

    static void Replace(World world, Usage old, decimal amount, DateTimeOffset period, int observation)
    {
        old.Superseded = true;
        world.Add(world.Usages, new Usage
        {
            DispatchId = old.DispatchId, WindowId = old.WindowId, PeriodStart = period, Amount = amount, Unit = old.Unit,
            Confirmed = true, Attempt = old.Attempt, At = world.Now, ObservationId = observation, Corrects = old.Id,
        });
    }

    public static Account AddAccount(World world, string? provider, string? label, bool sample = false)
    {
        new Checks().Require(Providers.All.Contains(provider), "provider", "Choose a provider.")
            .Text(label, "label", "an account name", 80)
            .Require(!world.Accounts.Any(a => a.Provider == provider && a.Label == label?.Trim()), "label", "This provider already has an account with that name.")
            .ThrowIfAny();
        return world.Add(world.Accounts, new Account
        {
            Id = World.NewId("a-"), Provider = provider!, Label = label!.Trim(), Sample = sample,
            Confirmed = !world.Accounts.Any(a => a.Provider == provider && a.Confirmed),
        });
    }

    static void Apply(World world, Window window, WindowInput input)
    {
        new Checks().Require(world.Accounts.Any(a => a.Id == window.AccountId), "accountId", "Choose an account.")
            .Text(input.Label, "label", "a window name", 80)
            .Require(Providers.Units.Contains(input.Unit), "unit", "Choose a unit.")
            .Require(input.Unit != "cost" || input.Currency?.Length == 3, "currency", "Enter a three-letter currency.")
            .Require(input.Allowance is null or >= 0, "allowance", "The allowance can't be negative.")
            .Require(input.Unit != "percent" || input.Allowance is null or <= 100, "allowance", "A percentage can't be above 100.")
            .Require(input.Reserve >= 0, "reserve", "The reserve can't be negative.")
            .Require(input.Allowance == null || input.Reserve <= input.Allowance, "reserve", "The reserve can't be above the allowance.")
            .Require(input.Unit != "percent" || input.Reserve <= 100, "reserve", "A percentage can't be above 100.")
            .Require(!string.IsNullOrEmpty(input.Zone) && TimeZoneInfo.TryFindSystemTimeZoneById(input.Zone, out _), "zone", "Unknown time zone.")
            .Require(input.RenewHours is >= 0 and <= 8760, "renewHours", "Renewal is 0 to 8,760 hours.")
            .Require(input.RenewHours == 0 || input.Allowance != null, "allowance", "A renewing window needs an allowance.")
            .Require(input.Reset == null || input.Reset > world.Now, "reset", "The reset must be in the future.")
            .Require(input.RenewHours == 0 || input.Reset != null, "reset", "A renewing window needs its next reset.")
            .ThrowIfAny();
        window.Label = input.Label!.Trim();
        window.Unit = input.Unit!;
        window.Currency = input.Unit == "cost" ? input.Currency!.ToUpperInvariant() : null;
        window.Allowance = input.Allowance;
        window.Reserve = input.Reserve;
        window.Zone = input.Zone!;
        window.RenewHours = input.RenewHours;
        window.Reset = input.Reset?.ToUniversalTime();
    }

    /// <summary>Records the owner's figure, which replaces every earlier figure of this period.</summary>
    public static void Observe(World world, Window window, decimal? remaining, DateTimeOffset? at = null)
    {
        new Checks().Require(remaining is not < 0, "remaining", "The remaining amount can't be negative.")
            .Require(window.Unit != "percent" || remaining is not > 100, "remaining", "A percentage can't be above 100.")
            .Require(!(remaining > window.Allowance), "remaining", "Remaining can't be above the allowance.")
            .ThrowIfAny();
        world.Add(world.Observations, new Observation
        {
            WindowId = window.Id, PeriodStart = window.PeriodStart, Amount = remaining, Unit = window.Unit, Source = "manual",
            At = at ?? world.Now, Reset = window.Reset, Zone = window.Zone,
        });
    }
}
