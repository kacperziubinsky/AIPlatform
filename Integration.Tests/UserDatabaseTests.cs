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

    [Fact]
    public async Task ParallelWorkers_ClaimEachCvExactlyOnce()
    {
        static User.Data.UserDbContext New(DbContextOptions<User.Data.UserDbContext> o) => new(o);
        await using var db = await pg.CreateDbAsync<User.Data.UserDbContext>(New);
        var userId = Guid.NewGuid();
        db.Users.Add(new User.Models.UserProfile { Id = userId });
        var cvId = Guid.NewGuid();
        db.CVs.Add(new User.Models.CV
        {
            Id = cvId,
            UserId = userId,
            FileName = "cv.pdf",
            StorageKey = "k.pdf",
            UploadedAt = DateTime.UtcNow,
            AiConsentAt = DateTime.UtcNow,
            ParseStatus = User.Models.Enums.CvParseStatus.Pending
        });
        await db.SaveChangesAsync();

        var claims = await Task.WhenAll(Enumerable.Range(0, 8).Select(async _ =>
        {
            await using var ctx = PostgresFixture.Reopen(db, New);
            return await User.Workers.CvParsingWorker.TryClaimNextAsync(ctx, CancellationToken.None);
        }));

        var won = Assert.Single(claims, c => c is not null);
        Assert.Equal(cvId, won!.Value.Cv.Id);
        Assert.False(won.Value.Abandoned);

        await using var fresh = PostgresFixture.Reopen(db, New);
        var stored = await fresh.CVs.SingleAsync();
        Assert.Equal(User.Models.Enums.CvParseStatus.Processing, stored.ParseStatus);
        Assert.True(stored.NextParseAttemptAt > DateTime.UtcNow);
    }

    [Fact]
    public async Task AbandonedCv_IsReclaimedAfterLeaseExpires()
    {
        static User.Data.UserDbContext New(DbContextOptions<User.Data.UserDbContext> o) => new(o);
        await using var db = await pg.CreateDbAsync<User.Data.UserDbContext>(New);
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
            ParseStatus = User.Models.Enums.CvParseStatus.Processing,
            NextParseAttemptAt = DateTime.UtcNow.AddMinutes(-1)
        });
        await db.SaveChangesAsync();

        var claim = await User.Workers.CvParsingWorker.TryClaimNextAsync(db, CancellationToken.None);

        Assert.NotNull(claim);
        Assert.True(claim.Value.Abandoned);
        Assert.Null(await User.Workers.CvParsingWorker.TryClaimNextAsync(db, CancellationToken.None));
    }
}
