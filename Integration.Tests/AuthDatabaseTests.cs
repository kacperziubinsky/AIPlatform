using Auth.Data;
using Auth.DTOs;
using AuthUser = Auth.Models.User;
using Auth.Models.Enums;
using Auth.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace Integration.Tests;

[Collection(PostgresCollection.Name)]
public class AuthDatabaseTests(PostgresFixture pg)
{
    private static AuthDbContext New(DbContextOptions<AuthDbContext> o) => new(o);

    [Fact]
    public async Task UniqueIndex_RejectsSameEmailTwice()
    {
        await using var db = await pg.CreateDbAsync<AuthDbContext>(New);
        db.Users.Add(new AuthUser { Id = Guid.NewGuid(), Email = "a@example.com", Password = "x" });
        await db.SaveChangesAsync();

        await using var other = PostgresFixture.Reopen(db, New);
        other.Users.Add(new AuthUser { Id = Guid.NewGuid(), Email = "a@example.com", Password = "y" });

        var ex = await Assert.ThrowsAsync<DbUpdateException>(() => other.SaveChangesAsync());
        Assert.Equal("23505", Assert.IsType<Npgsql.PostgresException>(ex.InnerException).SqlState);
    }

    [Fact]
    public async Task ParallelRegistrations_CreateExactlyOneAccount()
    {
        await using var db = await pg.CreateDbAsync<AuthDbContext>(New);
        var request = new RegisterRequest { Email = "race@example.com", Password = "Password123!", Role = Role.Applicant };

        var results = await Task.WhenAll(Enumerable.Range(0, 5).Select(async _ =>
        {
            await using var ctx = PostgresFixture.Reopen(db, New);
            try
            {
                await CreateService(ctx).RegisterAsync(request);
                return "ok";
            }
            catch (InvalidOperationException)
            {
                return "conflict";
            }
        }));

        Assert.Single(results, r => r == "ok");
        Assert.Equal(4, results.Count(r => r == "conflict"));
        Assert.Equal(1, await db.Users.CountAsync());
    }

    private static AuthService CreateService(AuthDbContext db)
    {
        var jwt = new Mock<IJwtService>();
        jwt.Setup(j => j.GenerateToken(It.IsAny<AuthUser>())).Returns(("token", DateTime.UtcNow.AddHours(1)));
        return new AuthService(db, jwt.Object, new PasswordHasher<AuthUser>(), Mock.Of<IUserServiceClient>(), Mock.Of<IAccountDataClient>(),
            NullLogger<AuthService>.Instance);
    }
}
