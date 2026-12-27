using Microsoft.Data.Sqlite;
using System.Text.Json;
using System.Net;

var path = Environment.GetEnvironmentVariable("GUIZZO_DB");
var builder = WebApplication.CreateBuilder(new WebApplicationOptions {
    WebRootPath = Path.GetFullPath("web/dist/web/browser")
});
builder.WebHost.ConfigureKestrel(k => k.Listen(IPAddress.Loopback, path == null ? 5168 : 0));
var app = builder.Build();
using var db = new SqliteConnection(new SqliteConnectionStringBuilder {
    DataSource = path ?? "guizzo.db", ForeignKeys = true
}.ToString());
db.Open();
var clock = TimeProvider.System;
SqliteCommand Sql(string text, params object[] values) {
    var cmd = db.CreateCommand();
    cmd.CommandText = text;
    for(int i=0;i<values.Length;i++) cmd.Parameters.AddWithValue("$"+i,values[i]);
    return cmd;
}
Sql("BEGIN IMMEDIATE").ExecuteNonQuery();
if ((long)Sql("PRAGMA user_version").ExecuteScalar()! == 0)
    Sql("""
        CREATE TABLE goals(id TEXT PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE checks(id INTEGER PRIMARY KEY, goal TEXT REFERENCES goals(id), data TEXT NOT NULL);
        CREATE TABLE workspace(revision INTEGER NOT NULL);
        INSERT INTO workspace VALUES(0);
        PRAGMA user_version=1;
        """).ExecuteNonQuery();
Sql("COMMIT").ExecuteNonQuery();
app.Use(async (ctx,next) => {
    var req=ctx.Request;
    if(req.Host.Host!="127.0.0.1" || (req.Method!="GET" &&
       (req.Headers.Origin.ToString()!="http://"+req.Host || !req.HasJsonContentType()))) {
        ctx.Response.StatusCode=403;
        return;
    }
    ctx.Response.Headers.ContentSecurityPolicy="default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
List<T> Read<T>(string table) {
    using var rows=Sql($"SELECT data FROM {table} ORDER BY rowid").ExecuteReader();
    var result=new List<T>();
    while(rows.Read()) result.Add(JsonSerializer.Deserialize<T>(rows.GetString(0))!);
    return result;
}
long Revision() => (long)Sql("SELECT revision FROM workspace").ExecuteScalar()!;
object Snapshot() => new {revision=Revision(),goals=Read<Goal>("goals"),checks=Read<Check>("checks")};
app.MapGet("/api",()=>{lock(db) return Snapshot();});
IResult Write(long version,Func<string?> change) {
    lock(db) {
        using var tx=db.BeginTransaction();
        if(Revision()!=version) return Results.Conflict("Workspace changed. Reload and review your edits.");
        if(change() is string error) return Results.BadRequest(error);
        Sql("UPDATE workspace SET revision=revision+1").ExecuteNonQuery();
        tx.Commit();
        return Results.Ok(Snapshot());
    }
}
app.MapPost("/api/goals/{version:long}",(long version,Goal g)=>Write(version,()=>{
    var errors=new List<string>();
    if(string.IsNullOrWhiteSpace(g.Title)) errors.Add("Title");
    if(g.Priority is <1 or >5) errors.Add("Priority");
    if(!DateOnly.TryParseExact(g.Date,"yyyy-MM-dd",out _)) errors.Add("Target date");
    if(string.IsNullOrWhiteSpace(g.Metric)||string.IsNullOrWhiteSpace(g.Unit)) errors.Add("Metric and unit");
    if(g.Direction is not ("Increase" or "Decrease") || g.Target==g.Baseline ||
        (g.Target>g.Baseline)!=(g.Direction=="Increase")) errors.Add("Target and direction");
    if(errors.Count>0) return "Check "+string.Join(", ",errors);
    if(g.Id=="") g=g with { Id=Guid.NewGuid().ToString(),Status="Active" };
    else if(g.Status is not ("Active" or "Paused" or "Archived") ||
        !Read<Goal>("goals").Any(x=>x.Id==g.Id && x.Status!="Archived")) return "Invalid goal";
    Sql("INSERT INTO goals VALUES($0,$1) ON CONFLICT(id) DO UPDATE SET data=excluded.data",g.Id,JsonSerializer.Serialize(g)).ExecuteNonQuery();
    return null;
}));
app.MapPost("/api/checks/{version:long}",(long version,Check c)=>Write(version,()=>{
    if(!Read<Goal>("goals").Any(x=>x.Id==c.Goal && x.Status!="Archived")) return "Invalid goal";
    Sql("INSERT INTO checks(goal,data) VALUES($0,$1)",c.Goal,JsonSerializer.Serialize(c with {Time=clock.GetUtcNow()})).ExecuteNonQuery();
    return null;
}));
app.Run();
record Goal(string Id,string Title,int Priority,string Date,string Metric,string Unit,string Direction,decimal Baseline,decimal Target,string Status);
record Check(string Goal,decimal Value,string? Note,DateTimeOffset Time=default);
