using Microsoft.EntityFrameworkCore;

namespace Integration.Tests;

[Collection(PostgresCollection.Name)]
public class UserDatabaseTests(PostgresFixture pg)
{
    [Fact]
    public async Task Migrations_ApplyAndCvRetryColumnsAreUsable()
    {
        await using var db = await pg.CreateDbAsync<User.Data.UserDbContext>(o => new(o));
        var userId = Guid.NewGuid();
        db.Users.Add(new User.Models.UserProfile { Id = userId });
        db.CVs.Add(new User.Models.CV
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            FileName = "cv.pdf",
            StorageKey = "k.pdf",
            UploadedAt = DateTime.UtcNow,
            AiConsentAt = DateTime.UtcNow,
            ParseAttempts = 2,
            NextParseAttemptAt = DateTime.UtcNow.AddMinutes(1)
        });
        await db.SaveChangesAsync();

        var due = await db.CVs.CountAsync(c => c.NextParseAttemptAt <= DateTime.UtcNow.AddMinutes(5));
        Assert.Equal(1, due);
    }
}
