record Dispatch(string Id, string Key, string Body, string Status, string[] Windows, DateTimeOffset Started, string? JobId = null, DateTimeOffset? Accepted = null, Window[]? Periods = null, string? Goal = null, int? Effort = null, bool? Aligned = null, string? Destination = null, string? Agent = null, string? Summary = null, string? Waiting = null);
record Settlement(string Dispatch, string Window, DateTimeOffset Period, string? Reading, int Amount, bool Confirmed = false);
record Command(string Id);
record Receipt(string JobId, string Status, bool Deduplicated);
class FixtureClock(DateTimeOffset instant) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => instant;
}
