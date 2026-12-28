using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Guizzo.Data;

public class GuizzoDb(DbContextOptions<GuizzoDb> options) : DbContext(options)
{
    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<CheckIn> CheckIns => Set<CheckIn>();
    public DbSet<Milestone> Milestones => Set<Milestone>();
    public DbSet<Feature> Features => Set<Feature>();
    public DbSet<WorkItem> WorkItems => Set<WorkItem>();
    public DbSet<HistoryEntry> History => Set<HistoryEntry>();
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Window> Windows => Set<Window>();
    public DbSet<Observation> Observations => Set<Observation>();
    public DbSet<PeriodRecord> Periods => Set<PeriodRecord>();
    public DbSet<Calibration> Calibrations => Set<Calibration>();
    public DbSet<Dispatch> Dispatches => Set<Dispatch>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<Usage> Usages => Set<Usage>();
    public DbSet<AuditEvent> Audit => Set<AuditEvent>();
    public DbSet<ProviderBlock> Blocks => Set<ProviderBlock>();
    public DbSet<WorkflowRun> WorkflowRuns => Set<WorkflowRun>();
    public DbSet<ChangeSet> ChangeSets => Set<ChangeSet>();
    public DbSet<Commitment> Commitments => Set<Commitment>();
    public DbSet<ReviewSnapshot> Reviews => Set<ReviewSnapshot>();
    public DbSet<OwnerSession> Sessions => Set<OwnerSession>();
    public DbSet<Setting> Settings => Set<Setting>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder) =>
        builder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<ProviderBlock>().HasKey(b => b.Provider);
        model.Entity<ReviewSnapshot>().HasKey(r => r.Week);
        model.Entity<Setting>().HasKey(s => s.Name);
        model.Entity<CheckIn>().HasOne<Goal>().WithMany().HasForeignKey(c => c.GoalId);
        model.Entity<Window>().HasOne<Account>().WithMany().HasForeignKey(w => w.AccountId);
        model.Entity<Observation>().HasOne<Window>().WithMany().HasForeignKey(o => o.WindowId);
        model.Entity<Usage>().HasIndex(u => new { u.DispatchId, u.WindowId, u.Attempt, u.Corrects }).IsUnique();
        model.Entity<Reservation>().HasIndex(r => new { r.DispatchId, r.WindowId }).IsUnique();
        model.Entity<Dispatch>().HasIndex(d => d.ItemId);
        Json<WorkItem, List<AcceptanceCheck>>(model, i => i.Checks);
        Json<WorkItem, List<Estimate>>(model, i => i.Estimates);
        Json<WorkItem, List<string>>(model, i => i.Dependencies);
        Json<WorkItem, List<string>>(model, i => i.Providers);
        Json<Dispatch, List<string>>(model, d => d.Output);
        Json<Dispatch, List<string>>(model, d => d.Artifacts);
    }

    static void Json<TEntity, TValue>(ModelBuilder model, System.Linq.Expressions.Expression<Func<TEntity, TValue>> property)
        where TEntity : class where TValue : class, new() =>
        model.Entity<TEntity>().Property(property).HasConversion(
            v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
            v => JsonSerializer.Deserialize<TValue>(v, (JsonSerializerOptions?)null) ?? new TValue(),
            new ValueComparer<TValue>(
                (a, b) => JsonSerializer.Serialize(a, (JsonSerializerOptions?)null) == JsonSerializer.Serialize(b, (JsonSerializerOptions?)null),
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null).GetHashCode(),
                v => JsonSerializer.Deserialize<TValue>(JsonSerializer.Serialize(v, (JsonSerializerOptions?)null), (JsonSerializerOptions?)null)!));

    /// <summary>Instants are stored as UTC text, which also sorts in time order.</summary>
    class UtcConverter() : ValueConverter<DateTimeOffset, string>(
        v => v.UtcDateTime.ToString("O", System.Globalization.CultureInfo.InvariantCulture),
        v => DateTimeOffset.Parse(v, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.RoundtripKind));
}

/// <summary>Used by dotnet-ef when it adds a migration.</summary>
public class DesignTimeDb : IDesignTimeDbContextFactory<GuizzoDb>
{
    public GuizzoDb CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<GuizzoDb>().UseSqlite("Data Source=design.db").Options);
}
