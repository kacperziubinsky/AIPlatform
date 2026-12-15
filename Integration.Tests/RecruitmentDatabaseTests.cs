using Microsoft.EntityFrameworkCore;
using Moq;
using Recruitment.Data;
using Recruitment.DTOs;
using Recruitment.Models.Enums;
using Recruitment.Services;

namespace Integration.Tests;

[Collection(PostgresCollection.Name)]
public class RecruitmentDatabaseTests(PostgresFixture pg)
{
    private static RecruitmentDbContext New(DbContextOptions<RecruitmentDbContext> o) => new(o);

    [Fact]
    public async Task ParallelApply_CreatesOneApplicationAndReportsTheRestAsConflict()
    {
        await using var db = await pg.CreateDbAsync<RecruitmentDbContext>(New);
        var applicant = Guid.NewGuid();
        var offer = new OfferDto { Id = Guid.NewGuid(), AuthorId = Guid.NewGuid(), Title = "Backend", EndDate = DateTime.UtcNow.AddDays(5) };

        var offers = new Mock<IOfferServiceClient>();
        offers.Setup(o => o.GetOfferAsync(offer.Id, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
              .Returns(async () => { await Task.Delay(200); return offer; });
        var users = new Mock<IUserServiceClient>();
        users.Setup(u => u.GetCvAsync(applicant, It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
             .ReturnsAsync(new CvDto { ParseStatus = "Completed" });

        var request = new CreateApplicationRequest { OfferId = offer.Id, CvId = Guid.NewGuid() };

        var results = await Task.WhenAll(Enumerable.Range(0, 4).Select(async _ =>
        {
            await using var ctx = PostgresFixture.Reopen(db, New);
            return await new ApplicationService(ctx, offers.Object, users.Object, Mock.Of<IAiServiceClient>()).CreateAsync(applicant, request);
        }));

        Assert.Single(results, r => r is not null);
        Assert.Equal(1, await db.Applications.CountAsync());
        Assert.Equal(1, await db.StatusChanges.CountAsync());
    }

    [Fact]
    public async Task ParallelWorkers_ClaimEachApplicationExactlyOnce()
    {
        await using var db = await pg.CreateDbAsync<RecruitmentDbContext>(New);
        var applicant = Guid.NewGuid();
        var offer = new OfferDto { Id = Guid.NewGuid(), AuthorId = Guid.NewGuid(), Title = "Backend", EndDate = DateTime.UtcNow.AddDays(5) };
        var offers = new Mock<IOfferServiceClient>();
        offers.Setup(o => o.GetOfferAsync(offer.Id, It.IsAny<bool>(), It.IsAny<CancellationToken>())).ReturnsAsync(offer);
        var users = new Mock<IUserServiceClient>();
        users.Setup(u => u.GetCvAsync(applicant, It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
             .ReturnsAsync(new CvDto { ParseStatus = "Completed" });
        var created = await new ApplicationService(db, offers.Object, users.Object, Mock.Of<IAiServiceClient>())
            .CreateAsync(applicant, new CreateApplicationRequest { OfferId = offer.Id, CvId = Guid.NewGuid() });

        var claims = await Task.WhenAll(Enumerable.Range(0, 8).Select(async _ =>
        {
            await using var ctx = PostgresFixture.Reopen(db, New);
            return await Recruitment.Workers.AiEvaluationWorker.TryClaimNextAsync(ctx, CancellationToken.None);
        }));

        var won = Assert.Single(claims, c => c is not null);
        Assert.Equal(created!.Id, won!.Value.Application.Id);

        await using var fresh = PostgresFixture.Reopen(db, New);
        var stored = await fresh.Applications.SingleAsync();
        Assert.Equal(AiEvaluationStatus.Processing, stored.AiStatus);
        Assert.True(stored.AiNextAttemptAt > DateTime.UtcNow);
    }

    [Fact]
    public async Task StatusHistory_IsStoredAndReadBackInOrder()
    {
        await using var db = await pg.CreateDbAsync<RecruitmentDbContext>(New);
        var recruiter = Guid.NewGuid();
        var applicant = Guid.NewGuid();
        var offer = new OfferDto { Id = Guid.NewGuid(), AuthorId = recruiter, Title = "Backend", EndDate = DateTime.UtcNow.AddDays(5) };
        var offers = new Mock<IOfferServiceClient>();
        offers.Setup(o => o.GetOfferAsync(offer.Id, It.IsAny<bool>(), It.IsAny<CancellationToken>())).ReturnsAsync(offer);
        var users = new Mock<IUserServiceClient>();
        users.Setup(u => u.GetCvAsync(applicant, It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
             .ReturnsAsync(new CvDto { ParseStatus = "Completed" });
        var service = new ApplicationService(db, offers.Object, users.Object, Mock.Of<IAiServiceClient>());

        var created = await service.CreateAsync(applicant, new CreateApplicationRequest { OfferId = offer.Id, CvId = Guid.NewGuid() });
        await service.ChangeStatusAsync(recruiter, created!.Id, new ChangeStatusRequest { Status = ApplicationStatus.InReview, Note = "ok" });
        await service.ChangeStatusAsync(recruiter, created.Id, new ChangeStatusRequest { Status = ApplicationStatus.Rejected });

        await using var fresh = PostgresFixture.Reopen(db, New);
        var history = (await new ApplicationService(fresh, offers.Object, users.Object, Mock.Of<IAiServiceClient>()).GetByIdAsync(recruiter, created.Id))!.History;

        Assert.Equal(
            [ApplicationStatus.Submitted, ApplicationStatus.InReview, ApplicationStatus.Rejected],
            history.Select(h => h.ToStatus));
        Assert.Equal("ok", history[1].Note);
    }
}
