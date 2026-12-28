using Guizzo.Data;
using Guizzo.Features.Capacity;
using Microsoft.EntityFrameworkCore;

namespace Guizzo.Shared;

/// <summary>
/// The single owner's data. Writes are serialised in this process, and no network call is made
/// while the gate is held.
/// </summary>
public class Store(string path, TimeProvider clock)
{
    readonly Lock gate = new();
    readonly DbContextOptions<GuizzoDb> options =
        new DbContextOptionsBuilder<GuizzoDb>().UseSqlite(Upgrade.ConnectionString(path)).Options;

    public string Path { get; } = path;
    public DateTimeOffset Now => clock.GetUtcNow();

    public T Read<T>(Func<World, T> read)
    {
        lock (gate)
        {
            using var db = new GuizzoDb(options);
            var world = new World(db, Now);
            if (Renewal.Advance(world)) Save(world);
            return read(world);
        }
    }

    /// <summary>Changes data in one transaction. A thrown exception stores nothing.</summary>
    public T Write<T>(Func<World, T> change)
    {
        lock (gate)
        {
            using var db = new GuizzoDb(options);
            var world = new World(db, Now);
            Renewal.Advance(world);
            var result = change(world);
            Save(world);
            return result;
        }
    }

    public void Write(Action<World> change) => Write<object?>(world => { change(world); return null; });

    static void Save(World world)
    {
        world.Db.ChangeTracker.DetectChanges();
        if (!world.Db.ChangeTracker.HasChanges()) return;
        world.Set("revision", world.Get("revision", 0L) + 1);
        world.Db.SaveChanges();
    }
}
