namespace Guizzo.Data;

public class Goal
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public int Priority { get; set; } = 1;
    public string Date { get; set; } = "";
    public string Metric { get; set; } = "";
    public string Unit { get; set; } = "";
    public string Direction { get; set; } = "Increase";
    public decimal Baseline { get; set; }
    public decimal Target { get; set; }
    public string Status { get; set; } = "Active";
    public long Version { get; set; }
    public bool Sample { get; set; }
}

public class CheckIn
{
    public int Id { get; set; }
    public string GoalId { get; set; } = "";
    public decimal Value { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset Time { get; set; }
}

public class Milestone
{
    public string Id { get; set; } = "";
    public string GoalId { get; set; } = "";
    public string Title { get; set; } = "";
    public string Project { get; set; } = "";
    public string Repository { get; set; } = "";
    public string Ref { get; set; } = "";
    public long Version { get; set; }
    public bool Sample { get; set; }
}

public class Feature
{
    public string Id { get; set; } = "";
    public string MilestoneId { get; set; } = "";
    public string Title { get; set; } = "";
    public string Project { get; set; } = "";
    public string Repository { get; set; } = "";
    public string Ref { get; set; } = "";
    public long Version { get; set; }
    public bool Sample { get; set; }
}

public class Estimate
{
    public string Provider { get; set; } = "";
    public decimal Amount { get; set; }
    public string Unit { get; set; } = "requests";
}

public class AcceptanceCheck
{
    public string Text { get; set; } = "";
    /// <summary>null until the owner decides, then "accepted" or "rejected".</summary>
    public string? Verdict { get; set; }
}

public class WorkItem
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Prompt { get; set; } = "";
    public string Kind { get; set; } = "code";
    public string? GoalId { get; set; }
    public string? MilestoneId { get; set; }
    public string? FeatureId { get; set; }
    public int? Contribution { get; set; }
    public int? Value { get; set; }
    public int? Effort { get; set; }
    public bool Ready { get; set; }
    public bool Approved { get; set; }
    public DateTimeOffset? ApprovedAt { get; set; }
    public List<AcceptanceCheck> Checks { get; set; } = [];
    public List<string> Dependencies { get; set; } = [];
    public List<string> Providers { get; set; } = [];
    public List<Estimate> Estimates { get; set; } = [];
    public string Project { get; set; } = "";
    public string Repository { get; set; } = "";
    public string Ref { get; set; } = "";
    public int TimeLimitSeconds { get; set; } = 1800;
    public decimal? CostLimit { get; set; }
    public bool Publish { get; set; }
    public string Horizon { get; set; } = "Next";
    public string? Due { get; set; }
    public int Position { get; set; }
    public bool Pinned { get; set; }
    public bool Declined { get; set; }
    public DateTimeOffset? DeferUntil { get; set; }
    public DateTimeOffset? ClosedAt { get; set; }
    public long Version { get; set; }
    public bool Sample { get; set; }
}

public class HistoryEntry
{
    public int Id { get; set; }
    public string ItemId { get; set; } = "";
    public DateTimeOffset At { get; set; }
    public string Text { get; set; } = "";
}

public class Account
{
    public string Id { get; set; } = "";
    public string Provider { get; set; } = "";
    public string Label { get; set; } = "";
    /// <summary>The owner confirmed this account is the one signed in on the Tutti computer.</summary>
    public bool Confirmed { get; set; }
    public bool Sample { get; set; }
}

public class Window
{
    public string Id { get; set; } = "";
    public string AccountId { get; set; } = "";
    public string Label { get; set; } = "";
    public string Unit { get; set; } = "requests";
    public string? Currency { get; set; }
    public decimal? Allowance { get; set; }
    public decimal Reserve { get; set; }
    public string Zone { get; set; } = "UTC";
    /// <summary>Hours between resets of a fixed renewing allowance; 0 when it does not renew.</summary>
    public int RenewHours { get; set; }
    public DateTimeOffset PeriodStart { get; set; }
    public DateTimeOffset? Reset { get; set; }
    public long Version { get; set; }
    public bool Sample { get; set; }
}

public class Observation
{
    public int Id { get; set; }
    public string WindowId { get; set; } = "";
    public DateTimeOffset PeriodStart { get; set; }
    public decimal? Amount { get; set; }
    public string Unit { get; set; } = "requests";
    /// <summary>manual, tutti-run or estimate.</summary>
    public string Source { get; set; } = "manual";
    public DateTimeOffset At { get; set; }
    public DateTimeOffset? Reset { get; set; }
    public string Zone { get; set; } = "UTC";
    public string? CalibrationId { get; set; }
}

/// <summary>A closed period, kept for history.</summary>
public class PeriodRecord
{
    public int Id { get; set; }
    public string WindowId { get; set; } = "";
    public DateTimeOffset Start { get; set; }
    public DateTimeOffset End { get; set; }
    public decimal? Allowance { get; set; }
    public decimal Reserve { get; set; }
    public decimal? Used { get; set; }
    public string Source { get; set; } = "manual";
    public string Confidence { get; set; } = "Unknown";
}

public class Calibration
{
    public string Id { get; set; } = "";
    public string Provider { get; set; } = "";
    public string FromUnit { get; set; } = "";
    public string ToUnit { get; set; } = "";
    public decimal Factor { get; set; }
    public DateTimeOffset At { get; set; }
}

public class Dispatch
{
    public string Id { get; set; } = "";
    public string ItemId { get; set; } = "";
    public string AccountId { get; set; } = "";
    public string Provider { get; set; } = "";
    public string Key { get; set; } = "";
    public string Body { get; set; } = "";
    public string Destination { get; set; } = "";
    /// <summary>preview, pending, queued, running, blocked, succeeded, failed, cancelled, rejected, ambiguous, defect, unknown, closed.</summary>
    public string Status { get; set; } = "preview";
    public string Origin { get; set; } = "manual";
    public string? JobId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? FirstSentAt { get; set; }
    public DateTimeOffset? RetryAt { get; set; }
    public int Failures { get; set; }
    public DateTimeOffset? FinishedAt { get; set; }
    public bool CancelRequested { get; set; }
    public bool Settled { get; set; }
    public string? Agent { get; set; }
    public bool Substituted { get; set; }
    public bool SubstitutionAcknowledged { get; set; }
    public string? Summary { get; set; }
    public string? Waiting { get; set; }
    public DateTimeOffset? WaitingUntil { get; set; }
    public long? Turns { get; set; }
    public long? InputTokens { get; set; }
    public long? OutputTokens { get; set; }
    public decimal? CostUsd { get; set; }
    public List<string> Output { get; set; } = [];
    public List<string> Artifacts { get; set; } = [];
    public string? Cursor { get; set; }
    public string? Error { get; set; }
    public DateTimeOffset? AcceptedAt { get; set; }
    public string? AcceptedGoalId { get; set; }
    public int? AcceptedEffort { get; set; }
    public bool? Aligned { get; set; }
}

public class Reservation
{
    public int Id { get; set; }
    public string DispatchId { get; set; } = "";
    public string WindowId { get; set; } = "";
    public DateTimeOffset PeriodStart { get; set; }
    public decimal Amount { get; set; }
    public string Unit { get; set; } = "requests";
    public bool Released { get; set; }
}

public class Usage
{
    public int Id { get; set; }
    public string DispatchId { get; set; } = "";
    public string WindowId { get; set; } = "";
    public DateTimeOffset PeriodStart { get; set; }
    public decimal Amount { get; set; }
    public string Unit { get; set; } = "requests";
    public bool Confirmed { get; set; }
    public int Attempt { get; set; }
    public DateTimeOffset At { get; set; }
    /// <summary>The reading this usage came after. A newer reading already includes it.</summary>
    public int ObservationId { get; set; }
    /// <summary>The owner's calibration that converted the run's figure, if any.</summary>
    public string? CalibrationId { get; set; }
    /// <summary>The usage entry this one corrects or moves.</summary>
    public int? Corrects { get; set; }
    public bool Superseded { get; set; }
}

public class AuditEvent
{
    public long Id { get; set; }
    public string? DispatchId { get; set; }
    public DateTimeOffset At { get; set; }
    public string Actor { get; set; } = "";
    public string Event { get; set; } = "";
    public string Outcome { get; set; } = "";
}

public class ProviderBlock
{
    public string Provider { get; set; } = "";
    public string Reason { get; set; } = "";
    public DateTimeOffset? Until { get; set; }
    public DateTimeOffset At { get; set; }
}

public class WorkflowRun
{
    public string Id { get; set; } = "";
    public string WorkflowId { get; set; } = "";
    public string Title { get; set; } = "";
    public string Parameters { get; set; } = "{}";
    public string? RunId { get; set; }
    public string Status { get; set; } = "pending";
    public string Steps { get; set; } = "[]";
    public DateTimeOffset StartedAt { get; set; }
}

public class ChangeSet
{
    public string Id { get; set; } = "";
    public DateTimeOffset At { get; set; }
    public string Applied { get; set; } = "[]";
    public string Inverse { get; set; } = "[]";
    public bool Undone { get; set; }
}

public class Commitment
{
    public int Id { get; set; }
    public string Week { get; set; } = "";
    public string ItemId { get; set; } = "";
    public DateTimeOffset At { get; set; }
}

public class ReviewSnapshot
{
    public string Week { get; set; } = "";
    public string Digest { get; set; } = "";
    public bool Revised { get; set; }
}

public class OwnerSession
{
    public string Id { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
}

public class Setting
{
    public string Name { get; set; } = "";
    public string Value { get; set; } = "";
}
