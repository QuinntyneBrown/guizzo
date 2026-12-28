using System.Text.Json;
using Guizzo.Data;
using Microsoft.EntityFrameworkCore;

namespace Guizzo.Shared;

/// <summary>One consistent, tracked view of the owner's data.</summary>
public class World(GuizzoDb db, DateTimeOffset now)
{
    public GuizzoDb Db { get; } = db;
    public DateTimeOffset Now { get; set; } = now;

    List<Goal>? goals;
    List<CheckIn>? checkIns;
    List<Milestone>? milestones;
    List<Feature>? features;
    List<WorkItem>? items;
    List<Account>? accounts;
    List<Window>? windows;
    List<Observation>? observations;
    List<Dispatch>? dispatches;
    List<Reservation>? reservations;
    List<Usage>? usages;
    List<Calibration>? calibrations;
    List<ProviderBlock>? blocks;
    Dictionary<string, Setting>? settings;

    public List<Goal> Goals => goals ??= [.. Db.Goals];
    public List<CheckIn> CheckIns => checkIns ??= [.. Db.CheckIns.OrderBy(c => c.Id)];
    public List<Milestone> Milestones => milestones ??= [.. Db.Milestones];
    public List<Feature> Features => features ??= [.. Db.Features];
    public List<WorkItem> Items => items ??= [.. Db.WorkItems];
    public List<Account> Accounts => accounts ??= [.. Db.Accounts];
    public List<Window> Windows => windows ??= [.. Db.Windows];
    public List<Observation> Observations => observations ??= [.. Db.Observations.OrderBy(o => o.Id)];
    public List<Dispatch> Dispatches => dispatches ??= [.. Db.Dispatches];
    public List<Reservation> Reservations => reservations ??= [.. Db.Reservations];
    public List<Usage> Usages => usages ??= [.. Db.Usages];
    public List<Calibration> Calibrations => calibrations ??= [.. Db.Calibrations];
    public List<ProviderBlock> Blocks => blocks ??= [.. Db.Blocks];

    public T Add<T>(List<T> list, T value) where T : class
    {
        list.Add(value);
        Db.Add(value);
        return value;
    }

    public void Remove<T>(List<T> list, T value) where T : class
    {
        list.Remove(value);
        Db.Remove(value);
    }

    public Goal Goal(string id) => Goals.Find(g => g.Id == id) ?? throw new Missing("The goal");
    public WorkItem Item(string id) => Items.Find(i => i.Id == id) ?? throw new Missing("The work item");
    public Dispatch Dispatch(string id) => Dispatches.Find(d => d.Id == id) ?? throw new Missing("The dispatch");
    public Account Account(string id) => Accounts.Find(a => a.Id == id) ?? throw new Missing("The account");
    public Window Window(string id) => Windows.Find(w => w.Id == id) ?? throw new Missing("The window");

    Dictionary<string, Setting> AllSettings => settings ??= Db.Settings.ToDictionary(s => s.Name);

    public T Get<T>(string name, T fallback) =>
        AllSettings.TryGetValue(name, out var setting) ? JsonSerializer.Deserialize<T>(setting.Value, Json.Options) ?? fallback : fallback;

    public void Set<T>(string name, T value)
    {
        var text = JsonSerializer.Serialize(value, Json.Options);
        if (AllSettings.TryGetValue(name, out var setting)) setting.Value = text;
        else
        {
            var added = new Setting { Name = name, Value = text };
            AllSettings[name] = added;
            Db.Add(added);
        }
    }

    public void Audit(string? dispatch, string actor, string what, string outcome) =>
        Db.Add(new AuditEvent { DispatchId = dispatch, At = Now, Actor = actor, Event = what, Outcome = outcome });

    public void Note(string item, string text) => Db.Add(new HistoryEntry { ItemId = item, At = Now, Text = text });

    public static string NewId(string prefix) => prefix + Guid.NewGuid().ToString("N")[..12];
}

public static class Json
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
}
