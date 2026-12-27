record Window(string Id, string Provider, string Account, string Label, int? Remaining, int Reserve,
    DateTimeOffset Reset, bool SignedIn, int? Allowance = null, int RenewHours = 0, DateTimeOffset? Observed = null,
    string Source = "manual", int FreshHours = 24, string Zone = "UTC", string? Reading = null)
{
    public Window At(DateTimeOffset now)
    {
        if (Reset > now) return this;
        if (RenewHours == 0) return this with { Remaining = null };
        var start = Reset;
        var zone = TimeZoneInfo.FindSystemTimeZoneById(Zone);
        var local = TimeZoneInfo.ConvertTime(Reset, zone).DateTime;
        var next = Reset;
        do
        {
            start = next;
            local = local.AddHours(RenewHours);
            var valid = local;
            while (zone.IsInvalidTime(valid)) valid = valid.AddMinutes(1);
            var offset = zone.IsAmbiguousTime(valid) ? zone.GetAmbiguousTimeOffsets(valid).Max() : zone.GetUtcOffset(valid);
            next = new DateTimeOffset(valid, offset).ToUniversalTime();
        } while (next <= now);
        return this with { Remaining = Allowance, Reset = next, Observed = start, Source = "estimate" };
    }
    public string Status(DateTimeOffset now) =>
        Remaining == null || Observed == null ? "Unknown" :
        now >= Observed.Value.AddHours(FreshHours) && (Source != "estimate" || RenewHours == 0) ? "Stale" : Source == "estimate" ? "Estimated" : "Current";
    public object Summary(DateTimeOffset now, List<Window> windows, List<Decision> plan, List<Dispatch> jobs)
    {
        var held = jobs.Where(j => j.Status is "Pending" or "Running" or "Queued" or "Blocked" && j.Windows.Contains(Id))
            .Sum(j => plan.Single(d => d.Item.Id == j.Id).Item.Estimate);
        var account = windows.Where(w => w.Provider == Provider && w.Account == Account).Select(w => w.Id).ToHashSet();
        var scheduled = plan.Where(d => d.Reason == "Scheduled" && account.Contains(d.Item.Window)).Sum(d => d.Item.Estimate);
        var status = Status(now);
        int? available = status is "Current" or "Estimated" ? Remaining - Reserve - held : null;
        return new
        {
            status,
            held,
            available,
            unused = available - scheduled,
            used = Allowance - Remaining,
            ageHours = Observed == null ? (int?)null : (int)(now - Observed.Value).TotalHours
        };
    }
}
