using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using Guizzo.Data;
using Guizzo.Features.Assistance;
using Guizzo.Features.Capacity;
using Guizzo.Features.Execution;
using Guizzo.Features.Planning;
using Guizzo.Features.Review;
using Guizzo.Features.Roadmap;
using Guizzo.Features.Workspace;
using Guizzo.Shared;

var testDatabase = Environment.GetEnvironmentVariable("GUIZZO_DB");
var path = testDatabase ?? "guizzo.db";
try { Upgrade.Run(path); }
catch (Exception ex)
{
    Console.WriteLine(ex.Message);
    Environment.ExitCode = 1;
    return;
}

// The fake Tutti, the test clock and the test routes exist only beside a throwaway database.
var port = 0;
var fixture = testDatabase != null && int.TryParse(Environment.GetEnvironmentVariable("GUIZZO_FIXTURE"), out port) && port is > 0 and < 65536;
var testClock = testDatabase != null && DateTimeOffset.TryParse(Environment.GetEnvironmentVariable("GUIZZO_TIME"), out var instant)
    ? new TestClock(instant) : null;
TimeProvider clock = testClock ?? TimeProvider.System;

var store = new Store(path, clock);
var secrets = new Secrets(path);
var tutti = new Tutti(store, secrets, fixture ? port : 0);
var courier = new Courier(store, tutti);
var workflows = new Workflows(store, tutti);
var queue = new Queue(store, tutti, courier);
var access = new Access(store);
var exposed = access.Started.Enabled ? Access.Load(access.Started) : null;
if (access.Started.Enabled && exposed == null)
    Console.WriteLine("The certificate can't be read, so Guizzo listens on this computer only.");

var builder = WebApplication.CreateBuilder(new WebApplicationOptions { WebRootPath = Path.GetFullPath("web/dist/web/browser") });
builder.WebHost.ConfigureKestrel(k =>
{
    k.Limits.MaxRequestBodySize = 1024 * 1024;
    var listen = testDatabase != null ? 0 : access.Started.Port;
    if (exposed != null) k.Listen(IPAddress.Any, listen, o => o.UseHttps(exposed));
    else k.Listen(IPAddress.Loopback, testDatabase != null ? 0 : 5168);
});
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow);
builder.Services.Configure<RouteHandlerOptions>(o => o.ThrowOnBadRequest = true);
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(provider => new Planner(store, courier, queue, workflows, provider.GetRequiredService<ILogger<Planner>>()));
builder.Services.AddHostedService(provider => provider.GetRequiredService<Planner>());
var app = builder.Build();
var planner = app.Services.GetRequiredService<Planner>();

app.Use(async (context, next) =>
{
    try { await next(); }
    catch (Exception ex) when (!context.Response.HasStarted)
    {
        var reference = context.TraceIdentifier;
        var result = ex switch
        {
            Invalid invalid => Results.ValidationProblem(invalid.Errors.ToDictionary(e => e.Key, e => new[] { e.Value }), title: invalid.Message),
            Stale stale => Results.Problem(statusCode: 409, title: stale.Message, extensions: new Dictionary<string, object?> { ["current"] = stale.Current }),
            Missing missing => Results.Problem(statusCode: 404, title: missing.Message),
            BadHttpRequestException bad => Results.Problem(statusCode: bad.StatusCode, title: bad.StatusCode == 413 ? "The request is too large" : "The request is not valid"),
            JsonException => Results.Problem(statusCode: 400, title: "The request is not valid"),
            _ => Results.Problem(statusCode: 500, title: "Could not complete the request", detail: "Reference " + reference),
        };
        // Identifiers only: exception messages can carry the owner's text.
        if (ex is not (Invalid or Stale or Missing or BadHttpRequestException or JsonException))
            app.Logger.LogError("Request {Reference} failed: {Type}", reference, ex.GetType().Name);
        await result.ExecuteAsync(context);
    }
});
app.UseStatusCodePages();

var hosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "127.0.0.1" };
if (exposed != null) hosts.Add(access.Started.Host);
app.Use(async (context, next) =>
{
    var request = context.Request;
    context.Response.Headers.ContentSecurityPolicy =
        "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    // Tutti's callback has no browser origin; its signature authorises it.
    var callback = request.Path == "/api/callbacks/tutti";
    var changes = !HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method);
    if (!hosts.Contains(request.Host.Host)
        || changes && !callback && (request.Headers.Origin.ToString() != request.Scheme + "://" + request.Host
            || request.ContentLength > 0 && !request.HasJsonContentType()))
    {
        await Results.Problem(statusCode: 403, title: "This request came from somewhere else").ExecuteAsync(context);
        return;
    }
    if (exposed != null && !callback && request.Path.StartsWithSegments("/api") && request.Path != "/api/sign-in"
        && !access.SignedIn(request.Cookies[Access.Cookie]))
    {
        await Results.Problem(statusCode: 401, title: "Sign in to continue").ExecuteAsync(context);
        return;
    }
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();

var api = app.MapGroup("/api");
WorkspaceEndpoints.Map(api, store, tutti, secrets, () => planner.Error);
RoadmapEndpoints.Map(api, store);
CapacityEndpoints.Map(api, store);
PlanningEndpoints.Map(api, store);
ExecutionEndpoints.Map(api, store, tutti, courier, workflows, secrets, planner.Reconciled);
ReviewEndpoints.Map(api, store);
AssistanceEndpoints.Map(api, store);
api.MapPut("/settings/access", (AccessInput input) => store.Write(w => Access.Save(w, input)));
api.MapPost("/sign-in", async (SignInInput input, HttpContext context) =>
{
    var token = await access.SignIn(input.Passphrase);
    if (token == null) return Results.Problem(statusCode: 401, title: "That passphrase is not right");
    context.Response.Cookies.Append(Access.Cookie, token, new CookieOptions
    {
        HttpOnly = true, Secure = context.Request.IsHttps, SameSite = SameSiteMode.Strict, MaxAge = TimeSpan.FromHours(12),
    });
    return Results.Ok(new { signedIn = true });
});
api.MapPost("/sign-out", (HttpContext context) =>
{
    access.SignOut(context.Request.Cookies[Access.Cookie]);
    context.Response.Cookies.Delete(Access.Cookie);
    return Results.Ok(new { signedIn = false });
});
if (testClock != null)
{
    api.MapPost("/test/clock", (TestInstant input) => { testClock.Set(input.Now); return Results.Ok(input); });
    api.MapPost("/test/fail-pass", () => { planner.FailNext(); return Results.NoContent(); });
}
api.MapFallback(() => Results.Problem(statusCode: 404, title: "Unknown route"));
// Every other address belongs to the single-page app.
app.MapFallbackToFile("index.html");
app.Run();

record TestInstant(DateTimeOffset Now);
