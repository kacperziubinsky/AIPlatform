using Microsoft.EntityFrameworkCore;
using Offer.Data;
using Offer.Extensions;
using Offer.Models.Enums;
using Offer.Services;

namespace Offer.Tests;

public class OfferInfoServiceTests
{
    private static OfferDbContext CreateDb() =>
        new(new DbContextOptionsBuilder<OfferDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);

    private static async Task SeedExpiredAsync(OfferDbContext db, string company, Category category,
        decimal? salaryMin = 10000, decimal? salaryMax = 15000) =>
        await TestData.SeedOfferAsync(db, company: company, category: category, salaryMin: salaryMin, salaryMax: salaryMax,
            start: DateTime.UtcNow.AddDays(-10), end: DateTime.UtcNow.AddDays(-1));

    [Fact]
    public async Task GetCompanies_ReturnsDistinctSortedCompaniesOfActiveOffers()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, company: "Beta");
        await TestData.SeedOfferAsync(db, company: "Alpha");
        await TestData.SeedOfferAsync(db, company: "Beta");
        await TestData.SeedOfferAsync(db, company: null);
        await TestData.SeedOfferAsync(db, company: "");
        await SeedExpiredAsync(db, "Expired", TestData.CategoryA);

        var companies = await new OfferInfoServices(db).GetCompanies();

        Assert.Equal(new[] { "Alpha", "Beta" }, companies);
    }

    [Fact]
    public async Task GetCompanies_SkipsSoftDeletedOffers()
    {
        await using var db = CreateDb();
        var deleted = await TestData.SeedOfferAsync(db, company: "Gone");
        deleted.DeletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        Assert.Empty(await new OfferInfoServices(db).GetCompanies());
    }

    [Fact]
    public async Task GetOfferCategories_CountsActiveOffersPerCategory()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA);
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA);
        await TestData.SeedOfferAsync(db, category: TestData.CategoryB);
        await SeedExpiredAsync(db, "Old", TestData.CategoryB);

        var counts = await new OfferInfoServices(db).GetOfferCategories();

        Assert.Equal(2, counts[TestData.CategoryA.GetDisplayName()]);
        Assert.Equal(1, counts[TestData.CategoryB.GetDisplayName()]);
    }

    [Fact]
    public async Task GetAvgSalary_AveragesRangeMidpointsOfActiveOffers()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: 10000, salaryMax: 20000); // 15000
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: 20001, salaryMax: 30000); // 25000.5
        await SeedExpiredAsync(db, "Old", TestData.CategoryA, salaryMin: 90000, salaryMax: 90000);

        var salaries = await new OfferInfoServices(db).GetAvgSalary();

        Assert.Equal(20000.25m, Assert.Single(salaries).Value);
    }

    [Fact]
    public async Task GetAvgSalary_OneSidedRange_UsesTheGivenValue()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: 10000, salaryMax: null);
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: null, salaryMax: 20000);

        var salaries = await new OfferInfoServices(db).GetAvgSalary();

        Assert.Equal(15000m, Assert.Single(salaries).Value);
    }

    [Fact]
    public async Task GetAvgSalary_SkipsOffersWithoutSalary()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: 10000, salaryMax: 10000);
        await TestData.SeedOfferAsync(db, category: TestData.CategoryA, salaryMin: null, salaryMax: null);

        var salaries = await new OfferInfoServices(db).GetAvgSalary();

        Assert.Equal(10000m, Assert.Single(salaries).Value);
    }

    [Fact]
    public void GetWorkMode_ReturnsEveryEnumValueWithDisplayName()
    {
        var modes = new OfferInfoServices(CreateDb()).GetWorkMode();

        Assert.Equal(Enum.GetValues<WorkMode>().Length, modes.Count);
        Assert.Contains(modes, m => m.Id == (int)WorkMode.Hybrid && m.Name == "Hybrid" && m.DisplayName == "Hybrydowo");
    }
}
