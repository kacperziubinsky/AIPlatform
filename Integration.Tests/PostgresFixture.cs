using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;

namespace Integration.Tests;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _container.StartAsync();

    public Task DisposeAsync() => _container.DisposeAsync().AsTask();

    public async Task<TContext> CreateDbAsync<TContext>(Func<DbContextOptions<TContext>, TContext> factory)
        where TContext : DbContext
    {
        var connectionString = new NpgsqlConnectionStringBuilder(_container.GetConnectionString())
        {
            Database = $"test_{Guid.NewGuid():N}"
        }.ConnectionString;

        var options = new DbContextOptionsBuilder<TContext>().UseNpgsql(connectionString).Options;
        var db = factory(options);
        await db.Database.MigrateAsync();
        return db;
    }

    public static TContext Reopen<TContext>(TContext db, Func<DbContextOptions<TContext>, TContext> factory)
        where TContext : DbContext =>
        factory(new DbContextOptionsBuilder<TContext>().UseNpgsql(db.Database.GetConnectionString()).Options);
}

[CollectionDefinition(Name)]
public class PostgresCollection : ICollectionFixture<PostgresFixture>
{
    public const string Name = "postgres";
}
