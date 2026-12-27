record RunDetails(string? Agent);
record JobResult(string? Summary);
record Waiting(string? Reason);
record JobRead(string JobId, string Status, RunDetails? Run, JobResult? Result, Waiting? Waiting);
record SendRequest(string Id, string? Body = null, string? Destination = null);
