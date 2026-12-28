using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Guizzo.Data;
using Guizzo.Shared;
using Microsoft.EntityFrameworkCore;

namespace Guizzo.Features.Workspace;

public record AccessSettings
{
    public bool Enabled { get; init; }
    public string PassphraseHash { get; init; } = "";
    public string Certificate { get; init; } = "";
    public string CertificateKey { get; init; } = "";
    public string Host { get; init; } = "";
    public int Port { get; init; } = 5168;
}

public record AccessInput(bool Enabled, string? Passphrase, string? Certificate, string? CertificateKey, string? Host, int? Port);
public record SignInInput(string? Passphrase);

/// <summary>The one owner's passphrase and sessions, used only once network access is on.</summary>
public class Access(Store store)
{
    public const string Cookie = "gz_session";
    const int Iterations = 210_000;

    readonly Lock gate = new();
    readonly List<DateTimeOffset> failures = [];

    /// <summary>Exposure is decided at start, so a change applies at the next start.</summary>
    public AccessSettings Started { get; } = store.Read(w => w.Get("access", new AccessSettings()));

    public static X509Certificate2? Load(AccessSettings settings)
    {
        try
        {
            using var pem = X509Certificate2.CreateFromPemFile(settings.Certificate, settings.CertificateKey == "" ? null : settings.CertificateKey);
            return X509CertificateLoader.LoadPkcs12(pem.Export(X509ContentType.Pkcs12), null);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or CryptographicException or ArgumentException) { return null; }
    }

    static string Hash(string passphrase)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        return Convert.ToBase64String(salt) + "." + Convert.ToBase64String(Rfc2898DeriveBytes.Pbkdf2(passphrase, salt, Iterations, HashAlgorithmName.SHA256, 32));
    }

    static bool Matches(string passphrase, string stored)
    {
        var parts = stored.Split('.');
        return parts.Length == 2 && CryptographicOperations.FixedTimeEquals(
            Rfc2898DeriveBytes.Pbkdf2(passphrase, Convert.FromBase64String(parts[0]), Iterations, HashAlgorithmName.SHA256, 32),
            Convert.FromBase64String(parts[1]));
    }

    public static object Save(World world, AccessInput input)
    {
        var current = world.Get("access", new AccessSettings());
        var next = current with
        {
            Enabled = input.Enabled,
            PassphraseHash = input.Passphrase is { Length: >= 12 } phrase ? Hash(phrase) : current.PassphraseHash,
            Certificate = input.Certificate ?? current.Certificate,
            CertificateKey = input.CertificateKey ?? current.CertificateKey,
            Host = input.Host?.Trim().ToLowerInvariant() ?? current.Host,
            Port = input.Port ?? current.Port,
        };
        var checks = new Checks().Require(input.Passphrase is null or { Length: 0 } or { Length: >= 12 }, "passphrase", "Use at least 12 characters.")
            .Require(next.Port is > 0 and < 65536, "port", "Choose a port from 1 to 65535.");
        if (input.Enabled)
            checks.Require(next.PassphraseHash != "", "passphrase", "Network access needs a passphrase.")
                .Require(Load(next) != null, "certificate", "Network access needs a readable certificate and key.")
                .Require(next.Host != "", "host", "Enter the name other devices use for this computer.");
        checks.ThrowIfAny();
        world.Set("access", next);
        world.Db.Sessions.ExecuteDelete();
        world.Audit(null, "owner", input.Enabled ? "Network access turned on" : "Network access turned off", "Applies at the next start");
        return new { restartNeeded = true };
    }

    static string Id(string token) => Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(token)));

    public bool SignedIn(string? token) =>
        token is { Length: > 0 } && store.Read(w => w.Db.Sessions.Find(Id(token))?.ExpiresAt > w.Now);

    public async Task<string?> SignIn(string? passphrase)
    {
        bool slow;
        lock (gate)
        {
            failures.RemoveAll(f => store.Now - f >= TimeSpan.FromSeconds(60));
            slow = failures.Count >= 10;
        }
        if (slow)
        {
            store.Write(w => w.Audit(null, "network", "Sign-in delayed", "10 failures within 60 seconds"));
            await Task.Delay(TimeSpan.FromSeconds(5));
        }
        var hash = store.Read(w => w.Get("access", new AccessSettings()).PassphraseHash);
        if (passphrase is not { Length: > 0 and <= 500 } || !Matches(passphrase, hash))
        {
            lock (gate) failures.Add(store.Now);
            return null;
        }
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        store.Write(w =>
        {
            w.Db.Add(new OwnerSession { Id = Id(token), CreatedAt = w.Now, ExpiresAt = w.Now.AddHours(12) });
            w.Audit(null, "owner", "Signed in", "Session opened");
        });
        return token;
    }

    public void SignOut(string? token)
    {
        if (token == null) return;
        store.Write(w =>
        {
            if (w.Db.Sessions.Find(Id(token)) is { } session) w.Db.Remove(session);
        });
    }
}
