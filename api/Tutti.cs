using System.Net.Http.Headers;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;

record ClientIdentity(string Id, string Name);
static class Tutti
{
    public static HttpClient? Open(bool fixture, int port, bool testDatabase)
    {
        var handler = new SocketsHttpHandler { AllowAutoRedirect = false, UseProxy = false, UseCookies = false };
        Uri address;
        string? token;
        if (fixture)
        {
            address = new Uri($"http://127.0.0.1:{port}");
            token = Environment.GetEnvironmentVariable("GUIZZO_TEST_TOKEN");
        }
        else
        {
            if (testDatabase) return null;
            token = Environment.GetEnvironmentVariable("TUTTI_TOKEN");
            var path = Environment.GetEnvironmentVariable("GUIZZO_TUTTI_CA");
            if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(path) ||
               !Uri.TryCreate(Environment.GetEnvironmentVariable("GUIZZO_TUTTI_URL"), UriKind.Absolute, out var uri) ||
               uri.Scheme != "https" || uri.Host != "127.0.0.1" || uri.UserInfo != "" || uri.PathAndQuery != "/" || uri.Fragment != "") return null;
            address = uri;
            try
            {
                var ca = X509CertificateLoader.LoadCertificateFromFile(path);
                if (!ca.Extensions.OfType<X509BasicConstraintsExtension>().Any(c => c.CertificateAuthority)) return null;
                // This trust store contains only the explicitly configured Tutti CA, which publishes no CRL.
                var policy = new X509ChainPolicy
                {
                    TrustMode = X509ChainTrustMode.CustomRootTrust,
                    DisableCertificateDownloads = true,
                    RevocationMode = X509RevocationMode.NoCheck
                };
                policy.CustomTrustStore.Add(ca);
                handler.SslOptions.CertificateChainPolicy = policy;
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Security.Cryptography.CryptographicException) { return null; }
        }
        if (string.IsNullOrWhiteSpace(token) || token.Any(char.IsWhiteSpace)) return null;
        var client = new HttpClient(handler) { BaseAddress = address, Timeout = TimeSpan.FromSeconds(3), MaxResponseContentBufferSize = 1024 * 1024 };
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }
    public static async Task<IResult> Identify(HttpClient? client)
    {
        if (client == null) return Results.BadRequest("Check the HTTPS loopback address, authority and server token.");
        try
        {
            using var response = await client.GetAsync("api/client");
            if (!response.IsSuccessStatusCode) return Results.BadRequest("Check the Tutti client token and permissions.");
            var id = await response.Content.ReadFromJsonAsync<ClientIdentity>();
            if (id != null && !string.IsNullOrWhiteSpace(id.Id) && !string.IsNullOrWhiteSpace(id.Name)) return Results.Ok(new { id.Name });
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException) { }
        return Results.BadRequest("Check the local Tutti service and its certificate.");
    }
}
