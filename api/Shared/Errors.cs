namespace Guizzo.Shared;

/// <summary>Refused input. Nothing is stored.</summary>
public class Invalid(Dictionary<string, string> errors) : Exception(string.Join(" ", errors.Values))
{
    public Dictionary<string, string> Errors { get; } = errors;
    public Invalid(string field, string message) : this(new Dictionary<string, string> { [field] = message }) { }
}

/// <summary>Collects field errors so that each invalid field is named at once.</summary>
public class Checks
{
    readonly Dictionary<string, string> errors = [];
    public Checks Require(bool ok, string field, string message)
    {
        if (!ok) errors.TryAdd(field, message);
        return this;
    }
    public Checks Text(string? value, string field, string label, int max = 200) =>
        Require(!string.IsNullOrWhiteSpace(value), field, $"Enter {label}.")
        .Require((value?.Length ?? 0) <= max, field, $"Shorten {label} to {max} characters.");
    public Checks Optional(string? value, string field, int max = 2000) =>
        Require((value?.Length ?? 0) <= max, field, $"Use at most {max} characters.");
    public void ThrowIfAny()
    {
        if (errors.Count > 0) throw new Invalid(errors);
    }
}

/// <summary>A newer version of the record exists. The newer values are returned.</summary>
public class Stale(object current) : Exception("This changed somewhere else. Your edits are kept; compare them with the newer values.")
{
    public object Current { get; } = current;
}

public class Missing(string what) : Exception(what + " no longer exists.");
