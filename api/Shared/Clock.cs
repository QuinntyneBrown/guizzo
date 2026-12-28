namespace Guizzo.Shared;

/// <summary>A clock that moves only when a test moves it.</summary>
public class TestClock(DateTimeOffset start) : TimeProvider
{
    DateTimeOffset now = start;
    public override DateTimeOffset GetUtcNow() => now;
    public void Set(DateTimeOffset value) => now = value.ToUniversalTime();
}
