using Microsoft.Data.Sqlite;
using System.Text.Json;
using System.Net;

var path = Environment.GetEnvironmentVariable("GUIZZO_DB");
var builder = WebApplication.CreateBuilder(new WebApplicationOptions {
    WebRootPath = Path.GetFullPath("web/dist/web/browser")
});
builder.WebHost.ConfigureKestrel(k => k.Listen(IPAddress.Loopback, path == null ? 5168 : 0));
Action refresh=()=>{};
builder.Services.AddHostedService(_=>new PlannerWorker(()=>refresh()));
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
if((long)Sql("PRAGMA user_version").ExecuteScalar()! == 1)
    Sql("CREATE TABLE items(id TEXT PRIMARY KEY,data TEXT NOT NULL); CREATE TABLE windows(id TEXT PRIMARY KEY,data TEXT NOT NULL); PRAGMA user_version=2").ExecuteNonQuery();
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
List<Decision> plan=[];
DateTimeOffset due=DateTimeOffset.MinValue;
void Replan(){
    var now=clock.GetUtcNow();
    var windows=Read<Window>("windows");
    plan=Planning.Build(Read<Goal>("goals"),Read<Item>("items"),windows,now);
    due=windows.Where(w=>w.Reset>now).Select(w=>w.Reset).DefaultIfEmpty(DateTimeOffset.MaxValue).Min();
}
refresh=()=>{lock(db) if(clock.GetUtcNow()>=due) Replan();};
object Snapshot(){
    refresh();
    return new {revision=Revision(),goals=Read<Goal>("goals"),checks=Read<Check>("checks"),windows=Read<Window>("windows"),plan,sample=Sample()};
}
app.MapGet("/api",()=>{lock(db) return Snapshot();});
IResult Write(long version,Func<string?> change) {
    lock(db) {
        using var tx=db.BeginTransaction();
        if(Revision()!=version) return Results.Conflict("Workspace changed. Reload and review your edits.");
        if(change() is string error) return Results.BadRequest(error);
        Sql("UPDATE workspace SET revision=revision+1").ExecuteNonQuery();
        tx.Commit();
        Replan();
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
    if(Sample() && g.Id=="")return "Remove the sample first.";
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
void Store<T>(string table,string id,T value) =>
    Sql($"INSERT INTO {table} VALUES($0,$1) ON CONFLICT(id) DO UPDATE SET data=excluded.data",id,JsonSerializer.Serialize(value)).ExecuteNonQuery();
bool Sample()=>Read<Goal>("goals").Any(g=>g.Id=="sample");
app.MapPost("/api/sample/{version:long}",(long version)=>Write(version,()=>{
    if(Read<Goal>("goals").Count+Read<Item>("items").Count+Read<Window>("windows").Count!=0) return "Start with an empty workspace.";
    Store("goals","sample",new Goal("sample","Reliable checkout",1,"2030-03-04","Successful orders","percent","Increase",90,99,"Active"));
    foreach(var provider in new[]{"codex","claude","agy","copilot"})
        foreach(var label in new[]{"short","weekly"}){
            var id=provider+label;
            Store("windows",id,new Window(id,provider,"Demo",label,provider=="agy"?null:label=="short"?12:40,2,
                clock.GetUtcNow().AddHours(label=="short"?5:168),true));
        }
    foreach(var (name,size) in new[]{("Regression",10),("Unrelated",1),("Too large",11)})
        Store("items",name,new Item(name,name,size==1?"":"sample","codexshort",3,size==1?5:4,3,size,"","Checkout tests pass",true,true));
    return null;
}));
app.MapPost("/api/remove/{version:long}",(long version)=>Write(version,()=>{
    if(!Sample())return "No sample";
    Sql("DELETE FROM checks WHERE goal='sample'; DELETE FROM goals WHERE id='sample'; DELETE FROM windows; DELETE FROM items").ExecuteNonQuery();
    return null;
}));
app.MapPost("/api/windows/{version:long}",(long version,Window w)=>Write(version,()=>{
    if(Sample())return "Remove the sample first.";
    if(w.Provider is not ("claude" or "codex" or "agy" or "copilot") || string.IsNullOrWhiteSpace(w.Account) ||
        string.IsNullOrWhiteSpace(w.Label) || w.Remaining<0 || w.Reserve<0 || w.Reset<=clock.GetUtcNow())return "Check account, window, quantities and future reset.";
    var old=Read<Window>("windows").Find(x=>x.Account==w.Account && x.Provider==w.Provider && x.Label==w.Label);
    w=w with{Id=old?.Id??Guid.NewGuid().ToString()};
    Store("windows",w.Id,w);
    return null;
}));
app.MapPost("/api/items/{version:long}",(long version,Item i)=>Write(version,()=>{
    if(Sample())return "Remove the sample first.";
    if(string.IsNullOrWhiteSpace(i.Title))return "Enter a work title.";
    var all=Read<Item>("items");
    var old=all.Find(x=>x.Id==i.Id);
    var next=i.Dependency;
    var chain=new List<string>{i.Title};
    while(next!=""){
        if(next==i.Id)return "Cycle: "+string.Join(" → ",chain.Append(i.Title));
        var dep=all.Find(x=>x.Id==next);
        if(dep==null)return "Unknown dependency";
        chain.Add(dep.Title);
        next=dep.Dependency;
    }
    if(i.Ready && (i.Contribution is <1 or >3 || i.Value is <1 or >5 || i.Effort is not (1 or 2 or 3 or 5 or 8)
        || string.IsNullOrWhiteSpace(i.Acceptance)))return "Ready needs contribution, value, effort and acceptance checks.";
    if(old==null)i=i with{Id=Guid.NewGuid().ToString()};
    if(old==null || !i.Ready || (i with{Approved=old.Approved})!=old)i=i with{Approved=false};
    Store("items",i.Id,i);
    return null;
}));

app.Run();
record Goal(string Id,string Title,int Priority,string Date,string Metric,string Unit,string Direction,decimal Baseline,decimal Target,string Status);
record Check(string Goal,decimal Value,string? Note,DateTimeOffset Time=default);
