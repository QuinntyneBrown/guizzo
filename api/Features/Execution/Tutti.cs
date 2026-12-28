using System.Net;
using System.Net.Http.Headers;
using System.Net.Security;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;
using Guizzo.Shared;

namespace Guizzo.Features.Execution;

public record ConnectionSettings(string Address = "", string Authority = "");

public record ConnectionState(
    DateTimeOffset? LastContact = null, string? ClientName = null, string? Fault = null, string? Remedy = null,
    string? AuthStopped = null, DateTimeOffset? PausedUntil = null, bool Unreachable = false);

public record Answer(HttpStatusCode Status, string Body, TimeSpan? RetryAfter)
{
    public bool Ok => (int)Status is >= 200 and < 300;
    public T? Read<T>() where T : class
    {
        try { return JsonSerializer.Deserialize<T>(Body, Json.Options); }
        catch (JsonException) { return null; }
    }
}

/// <summary>Where the token is kept. It never reaches the browser, a log or the database.</summary>
public class Secrets(string database)
{
    readonly string path = database + ".token";

    public string? Token
    {
        get
        {
            if (Environment.GetEnvironmentVariable("TUTTI_TOKEN") is { Length: > 0 } value) return value;
            if (!File.Exists(path)) return null;
            var bytes = File.ReadAllBytes(path);
            try
            {
                if (OperatingSystem.IsWindows()) bytes = ProtectedData.Unprotect(bytes, null, DataProtectionScope.CurrentUser);
            }
            catch (CryptographicException) { return null; }
            return Encoding.UTF8.GetString(bytes);
        }
    }

    public void Replace(string token)
    {
        var bytes = Encoding.UTF8.GetBytes(token);
        if (OperatingSystem.IsWindows()) bytes = ProtectedData.Protect(bytes, null, DataProtectionScope.CurrentUser);
        File.WriteAllBytes(path, bytes);
        if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(path, UnixFileMode.UserRead | UnixFileMode.UserWrite);
    }

    public void Remove() => File.Delete(path);

    /// <summary>The key that verifies Tutti's callbacks, or empty.</summary>
    public string CallbackSecret
    {
        get => File.Exists(database + ".callback") ? File.ReadAllText(database + ".callback") : "";
        set => File.WriteAllText(database + ".callback", value);
    }
}

/// <summary>
/// The only client of Tutti. It calls the allowed routes over validated TLS, or a loopback
/// fixture in tests, and stops itself when Tutti says to.
/// </summary>
public class Tutti(Store store, Secrets secrets, int fixturePort)
{
    readonly Lock gate = new();
    HttpClient? client;
    string built = "";

    public bool Fixture => fixturePort > 0;

    public ConnectionSettings Settings(World world)
    {
        var saved = world.Get("connection", new ConnectionSettings());
        return new(
            Environment.GetEnvironmentVariable("GUIZZO_TUTTI_URL") is { Length: > 0 } url ? url : saved.Address,
            Environment.GetEnvironmentVariable("GUIZZO_TUTTI_CA") is { Length: > 0 } ca ? ca : saved.Authority);
    }

    string? Token => Fixture ? secrets.Token ?? Environment.GetEnvironmentVariable("GUIZZO_TEST_TOKEN") : secrets.Token;

    public bool TokenSet => Token is { Length: > 0 };

    /// <summary>The fixture address replaces the configured one only when nothing else is configured.</summary>
    public Uri? Address(World world)
    {
        var address = Settings(world).Address;
        if (address == "" && Fixture) return new Uri($"http://127.0.0.1:{fixturePort}/");
        if (!Uri.TryCreate(address, UriKind.Absolute, out var uri) || uri.Scheme != "https" || uri.UserInfo != ""
            || uri.PathAndQuery != "/" || uri.Fragment != "") return null;
        return uri;
    }

    public bool Configured(World world) => Address(world) != null && TokenSet;

    public string Destination(World world) => Address(world) is { } address ? new Uri(address, "api/jobs").AbsoluteUri : "";

    static string Fingerprint(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)))[..16];

    /// <summary>Why no call may be made now, or null.</summary>
    public string? Halted(World world) => Halted(world, probe: false);

    /// <summary>A connection test may retry a configuration fault, never a refused token or a pause.</summary>
    string? Halted(World world, bool probe)
    {
        var state = world.Get("connectionState", new ConnectionState());
        if (!Configured(world)) return "Tutti is not configured.";
        if (state.AuthStopped != null && state.AuthStopped == Fingerprint(Token!)) return "Tutti refused the token. Replace it to continue.";
        if (state.Fault != null && !probe) return state.Fault;
        if (state.PausedUntil > world.Now) return "Tutti asked Guizzo to wait until " + state.PausedUntil.Value.ToString("u");
        return null;
    }

    HttpClient? Client()
    {
        var (address, authority) = store.Read(w => (Address(w), Settings(w).Authority));
        var token = Token;
        if (address == null || token == null || token.Any(char.IsWhiteSpace)) return null;
        var key = address + "|" + authority + "|" + Fingerprint(token);
        lock (gate)
        {
            if (key == built) return client;
            var handler = new SocketsHttpHandler { AllowAutoRedirect = false, UseProxy = false, UseCookies = false };
            if (authority != "" && address.Scheme == "https")
            {
                var root = Load(authority);
                if (root == null) return null;
                // Only this authority is trusted here. It publishes no revocation list, so revocation is skipped for it alone.
                var policy = new X509ChainPolicy
                {
                    TrustMode = X509ChainTrustMode.CustomRootTrust,
                    DisableCertificateDownloads = true,
                    RevocationMode = X509RevocationMode.NoCheck,
                };
                policy.CustomTrustStore.Add(root);
                handler.SslOptions = new SslClientAuthenticationOptions { CertificateChainPolicy = policy };
            }
            client = new HttpClient(handler) { BaseAddress = address, Timeout = TimeSpan.FromSeconds(5), MaxResponseContentBufferSize = 4 * 1024 * 1024 };
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            built = key;
            return client;
        }
    }

    public static X509Certificate2? Load(string path)
    {
        try
        {
            var certificate = X509CertificateLoader.LoadCertificateFromFile(path);
            return certificate.Extensions.OfType<X509BasicConstraintsExtension>().Any(c => c.CertificateAuthority) ? certificate : null;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or CryptographicException) { return null; }
    }

    /// <summary>One call. Null when no answer arrived or no call was allowed.</summary>
    public async Task<Answer?> Send(HttpMethod method, string route, string? body = null, string? key = null, bool probe = false)
    {
        if (store.Read(w => Halted(w, probe)) != null) return null;
        var http = Client();
        if (http == null) return null;
        using var request = new HttpRequestMessage(method, route);
        if (key != null) request.Headers.Add("Idempotency-Key", key);
        if (body != null)
        {
            request.Content = new ByteArrayContent(Encoding.UTF8.GetBytes(body));
            request.Content.Headers.ContentType = new MediaTypeHeaderValue("application/json");
        }
        try
        {
            using var response = await http.SendAsync(request);
            var retry = response.Headers.RetryAfter is { } after
                ? after.Delta ?? (after.Date - store.Now) : null;
            var answer = new Answer(response.StatusCode, await response.Content.ReadAsStringAsync(), retry);
            store.Write(w => Record(w, answer));
            return answer;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or IOException)
        {
            store.Write(w => w.Set("connectionState", w.Get("connectionState", new ConnectionState()) with
            {
                Unreachable = true,
                Remedy = ex is HttpRequestException { HttpRequestError: HttpRequestError.SecureConnectionError }
                    ? "Check Tutti's certificate authority, host name and certificate dates."
                    : "Check that Tutti is running at the configured address.",
            }));
            return null;
        }
    }

    void Record(World world, Answer answer)
    {
        var state = world.Get("connectionState", new ConnectionState()) with { Remedy = null, Unreachable = (int)answer.Status >= 500 };
        if (answer.Ok) state = state with { LastContact = world.Now, Fault = null, AuthStopped = null, PausedUntil = null };
        state = (int)answer.Status switch
        {
            401 => state with { AuthStopped = Fingerprint(Token ?? ""), Remedy = "Replace the client token." },
            403 => state with { Fault = "Tutti does not allow this route or origin.", Remedy = "Check the client's permissions, then test the connection." },
            421 => state with { Fault = "Tutti does not answer to this host name.", Remedy = "Fix the address, then test the connection." },
            429 => state with { PausedUntil = world.Now + (answer.RetryAfter ?? TimeSpan.FromSeconds(60)) },
            _ => state,
        };
        world.Set("connectionState", state);
    }

    /// <summary>A live event stream for one job, or null.</summary>
    public async Task<Stream?> Stream(string jobId, string? lastEventId, CancellationToken token)
    {
        if (store.Read(Halted) != null || Client() is not { } http) return null;
        var request = new HttpRequestMessage(HttpMethod.Get, $"api/jobs/{jobId}/events");
        request.Headers.Accept.ParseAdd("text/event-stream");
        if (lastEventId != null) request.Headers.TryAddWithoutValidation("Last-Event-ID", lastEventId);
        try
        {
            var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
            if (response.IsSuccessStatusCode) return await response.Content.ReadAsStreamAsync(token);
            response.Dispose();
            return null;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or IOException) { return null; }
    }

    public void Forget()
    {
        lock (gate) built = "";
    }
}
