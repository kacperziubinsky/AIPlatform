using Microsoft.EntityFrameworkCore;
using Offer.Data;
using Offer.DTOs;
using Offer.Models;
using Offer.Models.Enums;
using Offer.Services;

namespace Offer.Tests;

public class OfferServiceTests
{
    private static OfferDbContext CreateDb() =>
        new(new DbContextOptionsBuilder<OfferDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);


    [Fact]
    public async Task CreateOffer_Valid_SavesOfferWithAuthor()
    {
        await using var db = CreateDb();
        var userId = Guid.NewGuid();

        var result = await new OfferService(db).CreateOfferAsync(TestData.CreateRequest(), userId);

        Assert.Equal(userId, result.AuthorId);
        Assert.Equal("Backend dev", result.Title);
        Assert.Equal(1, await db.Offers.CountAsync());
    }

    [Fact]
    public async Task CreateOffer_NullStackAndRequirements_BecomeEmptyLists()
    {
        await using var db = CreateDb();

        var result = await new OfferService(db)
            .CreateOfferAsync(TestData.CreateRequest(stack: null, requirements: null), Guid.NewGuid());

        Assert.Empty(result.Stack);
        Assert.Empty(result.Requirements);
    }

    [Fact]
    public async Task CreateOffer_Requirements_AreTrimmedAndGetNewIds()
    {
        await using var db = CreateDb();
        var requirements = new List<Requirement>
        {
            new() { Name = "  C#  ", Description = "  dobrze  " }
        };

        var result = await new OfferService(db)
            .CreateOfferAsync(TestData.CreateRequest(requirements: requirements), Guid.NewGuid());

        var r = Assert.Single(result.Requirements);
        Assert.Equal("C#", r.Name);
        Assert.Equal("dobrze", r.Description);
        Assert.NotEqual(Guid.Empty, r.Id);
    }

    [Fact]
    public async Task CreateOffer_RequirementWithEmptyName_Throws()
    {
        await using var db = CreateDb();
        var requirements = new List<Requirement> { new() { Name = " " , Description = " " } };

        await Assert.ThrowsAsync<ArgumentException>(() =>
            new OfferService(db).CreateOfferAsync(TestData.CreateRequest(requirements: requirements), Guid.NewGuid()));
    }

    [Fact]
    public async Task CreateOffer_EmptyTitle_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(title: " "));

    [Fact]
    public async Task CreateOffer_TooLongTitle_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(title: new string('a', OfferLimits.TitleMaxLength + 1)));

    [Fact]
    public async Task CreateOffer_EmptyDescription_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(description: ""));

    [Fact]
    public async Task CreateOffer_TooLongDescription_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(description: new string('a', OfferLimits.DescriptionMaxLength + 1)));

    [Fact]
    public async Task CreateOffer_TooLongCompany_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(company: new string('a', OfferLimits.CompanyMaxLength + 1)));

    [Fact]
    public async Task CreateOffer_InvalidCategory_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(category: TestData.InvalidCategory));

    [Fact]
    public async Task CreateOffer_InvalidExperience_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(experience: TestData.InvalidExperience));

    [Fact]
    public async Task CreateOffer_StartDateInPast_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(
            start: DateTime.UtcNow.AddDays(-2), end: DateTime.UtcNow.AddDays(5)));

    [Fact]
    public async Task CreateOffer_EndDateEqualsStartDate_Throws()
    {
        var start = DateTime.UtcNow.AddDays(1);
        await AssertCreateThrows(TestData.CreateRequest(start: start, end: start));
    }

    [Fact]
    public async Task CreateOffer_EndDateBeforeStartDate_Throws() =>
        await AssertCreateThrows(TestData.CreateRequest(
            start: DateTime.UtcNow.AddDays(5), end: DateTime.UtcNow.AddDays(2)));

    private static async Task AssertCreateThrows(CreateOfferRequest request)
    {
        await using var db = CreateDb();

        await Assert.ThrowsAsync<ArgumentException>(() =>
            new OfferService(db).CreateOfferAsync(request, Guid.NewGuid()));

        Assert.Equal(0, await db.Offers.CountAsync());
    }


    [Fact]
    public async Task GetOfferById_Existing_ReturnsOffer()
    {
        await using var db = CreateDb();
        var seeded = await TestData.SeedOfferAsync(db);

        var result = await new OfferService(db).GetOfferByIdAsync(seeded.Id);

        Assert.NotNull(result);
        Assert.Equal(seeded.Id, result!.Id);
    }

    [Fact]
    public async Task GetOfferById_Missing_ReturnsNull()
    {
        await using var db = CreateDb();

        var result = await new OfferService(db).GetOfferByIdAsync(Guid.NewGuid());

        Assert.Null(result);
    }


    [Fact]
    public async Task GetOffersByAuthor_ReturnsOnlyAuthorsOffers_Newest_First ()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        await TestData.SeedOfferAsync(db, authorId: author, title: "stara", createdOn: DateTime.UtcNow.AddDays(-2));
        await TestData.SeedOfferAsync(db, authorId: author, title: "nowa", createdOn: DateTime.UtcNow);
        await TestData.SeedOfferAsync(db, authorId: Guid.NewGuid(), title: "cudza");

        var result = await new OfferService(db).GetOffersByAuthorAsync(author);

        Assert.Equal(new[] { "nowa", "stara" }, result.Select(o => o.Title));
    }


    [Fact]
    public async Task UpdateOffer_Valid_UpdatesFields()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);

        var result = await new OfferService(db).UpdateOfferAsync(
            seeded.Id,
            TestData.UpdateRequest(title: "Nowy tytuł", category: TestData.CategoryB),
            author);

        Assert.NotNull(result);
        Assert.Equal("Nowy tytuł", result!.Title);
        Assert.Equal(TestData.CategoryB, result.Category);
        Assert.Equal("Nowy tytuł", (await db.Offers.FindAsync(seeded.Id))!.Title);
    }

    [Fact]
    public async Task UpdateOffer_NotFound_Throws()
    {
        await using var db = CreateDb();

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            new OfferService(db).UpdateOfferAsync(Guid.NewGuid(), TestData.UpdateRequest(), Guid.NewGuid()));
    }

    [Fact]
    public async Task UpdateOffer_DifferentUser_ThrowsUnauthorized()
    {
        await using var db = CreateDb();
        var seeded = await TestData.SeedOfferAsync(db, authorId: Guid.NewGuid());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            new OfferService(db).UpdateOfferAsync(seeded.Id, TestData.UpdateRequest(), Guid.NewGuid()));
    }

    [Fact]
    public async Task UpdateOffer_InvalidData_Throws()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            new OfferService(db).UpdateOfferAsync(seeded.Id, TestData.UpdateRequest(title: ""), author));
    }

    [Fact]
    public async Task UpdateOffer_PastStartDateUnchanged_IsAllowed()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var pastStart = DateTime.UtcNow.AddDays(-5);
        var seeded = await TestData.SeedOfferAsync(db, authorId: author, start: pastStart, end: DateTime.UtcNow.AddDays(10));

        var result = await new OfferService(db).UpdateOfferAsync(
            seeded.Id,
            TestData.UpdateRequest(title: "Zmiana", start: pastStart, end: DateTime.UtcNow.AddDays(10)),
            author);

        Assert.Equal("Zmiana", result!.Title);
    }

    [Fact]
    public async Task UpdateOffer_StartDateChangedToPast_Throws()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            new OfferService(db).UpdateOfferAsync(
                seeded.Id,
                TestData.UpdateRequest(start: DateTime.UtcNow.AddDays(-3), end: DateTime.UtcNow.AddDays(5)),
                author));
    }


    [Fact]
    public async Task DeleteOffer_Valid_RemovesOffer()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);

        var result = await new OfferService(db).DeleteOfferAsync(seeded.Id, author);

        Assert.True(result);
        Assert.Equal(0, await db.Offers.CountAsync());
        var deleted = await db.Offers.IgnoreQueryFilters().SingleAsync();
        Assert.NotNull(deleted.DeletedAt);
    }

    [Fact]
    public async Task DeleteOffer_DeletedOffer_IsHiddenButAvailableWithIncludeDeleted()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);
        var service = new OfferService(db);

        await service.DeleteOfferAsync(seeded.Id, author);

        Assert.Null(await service.GetOfferByIdAsync(seeded.Id));
        Assert.NotNull((await service.GetOfferByIdAsync(seeded.Id, includeDeleted: true))!.DeletedAt);
        Assert.Empty((await service.GetOffersAsync(null)).Items);
        Assert.Empty(await service.GetOffersByAuthorAsync(author));
    }

    [Fact]
    public async Task DeleteOffer_AlreadyDeleted_ThrowsNotFound()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        var seeded = await TestData.SeedOfferAsync(db, authorId: author);
        await new OfferService(db).DeleteOfferAsync(seeded.Id, author);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            new OfferService(db).DeleteOfferAsync(seeded.Id, author));
    }

    [Fact]
    public async Task DeleteAuthorOffers_SoftDeletesOnlyThatAuthorsOffers()
    {
        await using var db = CreateDb();
        var author = Guid.NewGuid();
        await TestData.SeedOfferAsync(db, authorId: author);
        await TestData.SeedOfferAsync(db, authorId: author);
        await TestData.SeedOfferAsync(db, authorId: Guid.NewGuid(), title: "cudza");

        var count = await new OfferService(db).DeleteAuthorOffersAsync(author);

        Assert.Equal(2, count);
        Assert.Equal("cudza", Assert.Single(await db.Offers.ToListAsync()).Title);
    }

    [Fact]
    public async Task DeleteOffer_NotFound_Throws()
    {
        await using var db = CreateDb();

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            new OfferService(db).DeleteOfferAsync(Guid.NewGuid(), Guid.NewGuid()));
    }

    [Fact]
    public async Task DeleteOffer_DifferentUser_ThrowsAndKeepsOffer()
    {
        await using var db = CreateDb();
        var seeded = await TestData.SeedOfferAsync(db, authorId: Guid.NewGuid());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            new OfferService(db).DeleteOfferAsync(seeded.Id, Guid.NewGuid()));

        Assert.Equal(1, await db.Offers.CountAsync());
    }
    

    [Fact]
    public async Task GetOffers_ExcludesExpiredOffers()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "wygasła",
            start: DateTime.UtcNow.AddDays(-10), end: DateTime.UtcNow.AddDays(-1));
        await TestData.SeedOfferAsync(db, title: "aktywna");

        var result = await new OfferService(db).GetOffersAsync(null);

        Assert.Equal("aktywna", Assert.Single(result.Items).Title);
    }

    [Fact]
    public async Task GetOffers_OrdersByCreatedOnDescending()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "najstarsza", createdOn: DateTime.UtcNow.AddDays(-3));
        await TestData.SeedOfferAsync(db, title: "najnowsza", createdOn: DateTime.UtcNow);
        await TestData.SeedOfferAsync(db, title: "środkowa", createdOn: DateTime.UtcNow.AddDays(-1));

        var result = await new OfferService(db).GetOffersAsync(null);

        Assert.Equal(new[] { "najnowsza", "środkowa", "najstarsza" }, result.Items.Select(o => o.Title));
    }

    [Fact]
    public async Task GetOffers_FilterByCompany()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "A", company: "Alpha");
        await TestData.SeedOfferAsync(db, title: "B", company: "Beta");

        var result = await new OfferService(db)
            .GetOffersAsync(new OfferFilterRequest { Company = " Beta " });

        Assert.Equal("B", Assert.Single(result.Items).Title);
    }

    [Fact]
    public async Task GetOffers_FilterByCategory()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "A", category: TestData.CategoryA);
        await TestData.SeedOfferAsync(db, title: "B", category: TestData.CategoryB);

        var result = await new OfferService(db)
            .GetOffersAsync(new OfferFilterRequest { Category = TestData.CategoryB });

        Assert.Equal("B", Assert.Single(result.Items).Title);
    }

    [Fact]
    public async Task GetOffers_FilterByExperience()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "A", experience: TestData.ExperienceA);
        await TestData.SeedOfferAsync(db, title: "B", experience: TestData.ExperienceB);

        var result = await new OfferService(db)
            .GetOffersAsync(new OfferFilterRequest { Experience = TestData.ExperienceB });

        Assert.Equal("B", Assert.Single(result.Items).Title);
    }

    [Fact]
    public async Task GetOffers_FilterBySalaryRange()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "niska", salaryMin: 2000, salaryMax: 4000);
        await TestData.SeedOfferAsync(db, title: "średnia", salaryMin: 6000, salaryMax: 9000);
        await TestData.SeedOfferAsync(db, title: "wysoka", salaryMin: 15000, salaryMax: 20000);

        var result = await new OfferService(db)
            .GetOffersAsync(new OfferFilterRequest { MinSalary = 5000, MaxSalary = 10000 });

        Assert.Equal("średnia", Assert.Single(result.Items).Title);
    }

    [Fact]
    public async Task GetOffers_FilterBySalary_MatchesOverlappingRanges()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "nachodzi", salaryMin: 8000, salaryMax: 12000);
        await TestData.SeedOfferAsync(db, title: "tylko od", salaryMin: 11000, salaryMax: null);
        await TestData.SeedOfferAsync(db, title: "za niska", salaryMin: 5000, salaryMax: 9000);

        var result = await new OfferService(db)
            .GetOffersAsync(new OfferFilterRequest { MinSalary = 10000 });

        Assert.Equal(["nachodzi", "tylko od"], result.Items.Select(o => o.Title).Order().ToList());
    }

    [Fact]
    public async Task CreateOffer_SalaryRange_IsSavedWithType()
    {
        await using var db = CreateDb();

        var result = await new OfferService(db).CreateOfferAsync(
            TestData.CreateRequest(salaryMin: 12000, salaryMax: 18000, salaryType: SalaryType.Net), Guid.NewGuid());

        Assert.Equal(12000, result.SalaryMin);
        Assert.Equal(18000, result.SalaryMax);
        Assert.Equal(SalaryType.Net, result.SalaryType);
    }

    [Theory]
    [InlineData(20000, 10000)]
    [InlineData(-1, 10000)]
    [InlineData(null, -5)]
    public async Task CreateOffer_InvalidSalary_Throws(int? min, int? max)
    {
        await using var db = CreateDb();

        await Assert.ThrowsAsync<ArgumentException>(() => new OfferService(db)
            .CreateOfferAsync(TestData.CreateRequest(salaryMin: min, salaryMax: max), Guid.NewGuid()));
    }

    [Fact]
    public async Task CreateOffer_InvalidSalaryType_Throws()
    {
        await using var db = CreateDb();

        await Assert.ThrowsAsync<ArgumentException>(() => new OfferService(db)
            .CreateOfferAsync(TestData.CreateRequest(salaryType: (SalaryType)99), Guid.NewGuid()));
    }

    [Fact]
    public async Task GetOffers_ReturnsRequestedPageAndTotal()
    {
        await using var db = CreateDb();
        for (var i = 0; i < 5; i++)
            await TestData.SeedOfferAsync(db, title: $"o{i}", createdOn: DateTime.UtcNow.AddMinutes(-i));

        var result = await new OfferService(db).GetOffersAsync(new OfferFilterRequest { Page = 2, PageSize = 2 });

        Assert.Equal(new[] { "o2", "o3" }, result.Items.Select(o => o.Title));
        Assert.Equal(2, result.Page);
        Assert.Equal(5, result.TotalCount);
        Assert.Equal(3, result.TotalPages);
    }

    [Fact]
    public async Task GetOffers_PageSizeAboveMaximum_IsCapped()
    {
        await using var db = CreateDb();
        for (var i = 0; i < OfferFilterRequest.MaxPageSize + 5; i++)
            await TestData.SeedOfferAsync(db, title: $"o{i}");

        var result = await new OfferService(db).GetOffersAsync(new OfferFilterRequest { PageSize = 1_000_000 });

        Assert.Equal(OfferFilterRequest.MaxPageSize, result.Items.Count);
        Assert.Equal(OfferFilterRequest.MaxPageSize, result.PageSize);
    }

    [Fact]
    public async Task GetOffers_NonPositivePage_FallsBackToFirst()
    {
        await using var db = CreateDb();
        await TestData.SeedOfferAsync(db, title: "o");

        var result = await new OfferService(db).GetOffersAsync(new OfferFilterRequest { Page = 0, PageSize = 0 });

        Assert.Equal(1, result.Page);
        Assert.Single(result.Items);
    }

    [Fact]
    public void FilterRequest_PageSizeAboveMaximum_FailsValidation()
    {
        var request = new OfferFilterRequest { PageSize = 1_000_000 };
        var results = new List<System.ComponentModel.DataAnnotations.ValidationResult>();

        var valid = System.ComponentModel.DataAnnotations.Validator.TryValidateObject(
            request, new System.ComponentModel.DataAnnotations.ValidationContext(request), results, validateAllProperties: true);

        Assert.False(valid);
    }
}