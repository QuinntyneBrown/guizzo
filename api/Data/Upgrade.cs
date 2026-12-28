using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Guizzo.Data;

/// <summary>
/// Brings a database to the current schema. All work happens on a copy, so a failed
/// upgrade leaves the original file exactly as it was.
/// </summary>
public static class Upgrade
{
    /// <summary>PRAGMA user_version of databases created with EF Core migrations.</summary>
    const int EfVersion = 7;

    public static void Run(string path)
    {
        var version = File.Exists(path) ? Version(path) : 0;
        if (version > EfVersion || (version == EfVersion && Unknown(path)))
            throw new InvalidOperationException("This database is newer than this version of Guizzo. Upgrade Guizzo before opening it.");
        if (version == EfVersion && !Pending(path)) return;
        var copy = path + ".upgrading";
        File.Delete(copy);
        try
        {
            if (File.Exists(path)) Copy(path, copy);
            var legacy = version is > 0 and < EfVersion ? Legacy.Read(copy, version) : null;
            using (var db = Open(copy))
            {
                db.Database.Migrate();
                legacy?.Import(db);
                db.Database.ExecuteSqlRaw("PRAGMA user_version=7");
            }
            SqliteConnection.ClearAllPools();
            File.Move(copy, path, overwrite: true);
        }
        catch (Exception ex) when (ex is SqliteException or DbUpdateException or JsonException or InvalidOperationException or KeyNotFoundException or IOException)
        {
            SqliteConnection.ClearAllPools();
            File.Delete(copy);
            throw new InvalidOperationException("Migration failed. No changes applied. " + ex.Message);
        }
    }

    public static string ConnectionString(string path) =>
        new SqliteConnectionStringBuilder { DataSource = path, ForeignKeys = true }.ToString();

    static GuizzoDb Open(string path) =>
        new(new DbContextOptionsBuilder<GuizzoDb>().UseSqlite(ConnectionString(path)).Options);

    static int Version(string path)
    {
        using var db = new SqliteConnection(ConnectionString(path));
        db.Open();
        using var command = db.CreateCommand();
        command.CommandText = "PRAGMA user_version";
        return (int)(long)command.ExecuteScalar()!;
    }

    static bool Unknown(string path)
    {
        using var db = Open(path);
        return db.Database.GetAppliedMigrations().Except(db.Database.GetMigrations()).Any();
    }

    static bool Pending(string path)
    {
        using var db = Open(path);
        return db.Database.GetPendingMigrations().Any();
    }

    static void Copy(string from, string to)
    {
        using var source = new SqliteConnection(ConnectionString(from));
        using var target = new SqliteConnection(ConnectionString(to));
        source.Open();
        target.Open();
        source.BackupDatabase(target);
    }
}
