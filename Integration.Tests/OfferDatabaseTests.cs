using Microsoft.EntityFrameworkCore;
using Offer.Data;
using Offer.DTOs;
using Offer.Models;
using Offer.Services;

namespace Integration.Tests;

[Collection(PostgresCollection.Name)]
public class OfferDatabaseTests(PostgresFixture pg)
{
    private static OfferDbContext New(DbContextOptions<OfferDbContext> o) => new(o);

    [Fact]
    public async Task Search_IsCaseInsensitiveAndTreatsWildcardsLiterally()
    {
        await using var db = await pg.CreateDbAsync<OfferDbContext>(New);
        await Seed(db, "Senior .NET Developer");
        await Seed(db, "100% zdalnie: Java");
        await Seed(db, "Python_dev");
        var service = new OfferService(db);

        Assert.Equal("Senior .NET Developer", Assert.Single((await service.GetOffersAsync(new OfferFilterRequest { SearchTerm = "senior .net" })).Items).Title);
        Assert.Equal("100% zdalnie: Java", Assert.Single((await service.GetOffersAsync(new OfferFilterRequest { SearchTerm = "100%" })).Items).Title);
        Assert.Equal("Python_dev", Assert.Single((await service.GetOffersAsync(new OfferFilterRequest { SearchTerm = "_" })).Items).Title);
    }

    [Fact]
    public async Task DeletedOffer_IsHiddenFromListButReadableWithIncludeDeleted()
    {
        await using var db = await pg.CreateDbAsync<OfferDbContext>(New);
        var offer = await Seed(db, "Do usunięcia");
        var service = new OfferService(db);

        await service.DeleteOfferAsync(offer.Id, offer.AuthorId);

        Assert.Empty((await service.GetOffersAsync(null)).Items);
        Assert.Null(await service.GetOfferByIdAsync(offer.Id));
        var deleted = await service.GetOfferByIdAsync(offer.Id, includeDeleted: true);
        Assert.NotNull(deleted!.DeletedAt);
        Assert.Single(deleted.Requirements);
    }

    [Fact]
    public async Task Paging_ReturnsTotalCountAcrossPages()
    {
        await using var db = await pg.CreateDbAsync<OfferDbContext>(New);
        for (var i = 0; i < 7; i++)
            await Seed(db, $"Oferta {i}");

        var page = await new OfferService(db).GetOffersAsync(new OfferFilterRequest { Page = 3, PageSize = 3 });

        Assert.Single(page.Items);
        Assert.Equal(7, page.TotalCount);
        Assert.Equal(3, page.TotalPages);
    }

    private static async Task<JobOffer> Seed(OfferDbContext db, string title)
    {
        var offer = new JobOffer
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = title,
            Description = "Opis",
            StartDate = DateTime.UtcNow,
            EndDate = DateTime.UtcNow.AddDays(30),
            CreatedOn = DateTime.UtcNow,
            Requirements = [new Requirement { Id = Guid.NewGuid(), Name = "C#", Weight = 1 }]
        };
        db.Offers.Add(offer);
        await db.SaveChangesAsync();
        return offer;
    }
}
