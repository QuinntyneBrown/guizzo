using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Guizzo.Data;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

/// <summary>The exact request that would leave this device.</summary>
public static class Envelope
{
    const string Placeholder = "d-000000000000";

    static readonly JsonSerializerOptions Options = new() { DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull };

    public static string Title(WorkItem item, string id) => $"[gz-{id}] {item.Title}";

    public static string Prompt(WorkItem item, string id)
    {
        var text = new StringBuilder($"Dispatch gz-{id}.\n\n{(item.Prompt == "" ? item.Title : item.Prompt)}");
        if (item.Checks.Count > 0) text.Append("\n\nAcceptance checks:");
        foreach (var check in item.Checks) text.Append("\n- ").Append(check.Text);
        return text.ToString();
    }

    public static string Body(WorkItem item, string provider, string id, object? callback = null) => JsonSerializer.Serialize(new
    {
        kind = item.Kind,
        title = Title(item, id),
        prompt = Prompt(item, id),
        repository = item.Repository == "" ? null : new { url = item.Repository, @ref = item.Ref },
        requiredCapabilities = new[] { "agent:" + provider },
        localOnly = true,
        maxAttempts = 1,
        timeLimitSeconds = item.TimeLimitSeconds,
        pushBranch = item.Publish,
        callback,
    }, Options);

    /// <summary>Why a request is too large for Tutti, or null when it is within its limits.</summary>
    public static string? Oversize(WorkItem item, string provider)
    {
        if (Title(item, Placeholder).Length > 200) return "The title is longer than 200 characters.";
        if (Prompt(item, Placeholder).Length > 65536) return "The prompt is longer than 65,536 characters.";
        return Encoding.UTF8.GetByteCount(Body(item, provider, Placeholder)) > 128 * 1024 ? "The request is larger than 128 KiB." : null;
    }

    public static bool Fits(World world, WorkItem item, Account account) => Oversize(item, account.Provider) == null;

    /// <summary>A fingerprint of the fields an approval is bound to.</summary>
    public static string Bound(WorkItem item) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new object?[]
    {
        item.Title, item.Prompt, item.Repository, item.Ref, item.Providers,
        item.Estimates.OrderBy(e => e.Provider).ThenBy(e => e.Unit).Select(e => new object[] { e.Provider, e.Unit, e.Amount.ToString("0.####") }),
        item.TimeLimitSeconds, item.Publish,
    }))));
}
