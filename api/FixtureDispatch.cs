record Dispatch(string Id,string Key,string Body,string Status,string[] Windows,DateTimeOffset Started,string? JobId=null,DateTimeOffset? Accepted=null);
record Command(string Id);
record Receipt(string Id);
class FixtureClock(DateTimeOffset instant): TimeProvider {
    public override DateTimeOffset GetUtcNow()=>instant;
}
