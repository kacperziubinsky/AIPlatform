using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Recruitment.Data;
using Recruitment.DTOs;
using Recruitment.Models;
using Recruitment.Models.Enums;
using Recruitment.Services;

namespace Recruitment.Tests;

public class ApplicationFeatureTests
{
    private readonly Mock<IOfferServiceClient> _offers = new();
    private readonly Mock<IUserServiceClient> _users = new();

    private static RecruitmentDbContext CreateDb() =>
        new(new DbContextOptionsBuilder<RecruitmentDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);

    private ApplicationService CreateService(RecruitmentDbContext db) => new(db, _offers.Object, _users.Object, Mock.Of<IAiServiceClient>());

    [Fact]
    public async Task Create_RecordsSubmittedInHistory()
    {
        await using var db = CreateDb();
        var applicant = Guid.NewGuid();
        var offer = TestData.Offer();
        _offers.Setup(o => o.GetOfferAsync(offer.Id, false, It.IsAny<CancellationToken>())).ReturnsAsync(offer);
        _users.Setup(u => u.GetCvAsync(applicant, It.IsAny<Guid>(), false, It.IsAny<CancellationToken>())).ReturnsAsync(TestData.Cv());

        await CreateService(db).CreateAsync(applicant, TestData.CreateRequest(offer.Id));

        var change = await db.StatusChanges.SingleAsync();
        Assert.Null(change.FromStatus);
        Assert.Equal(ApplicationStatus.Submitted, change.ToStatus);
        Assert.Equal(applicant, change.ChangedBy);
        Assert.Equal(StatusChangeActor.Applicant, change.ChangedByRole);
    }

    [Fact]
    public async Task ChangeStatus_KeepsEveryChangeWithItsNote()
    {
        await using var db = CreateDb();
        var recruiter = Guid.NewGuid();
        var application = await TestData.SeedApplicationAsync(db, recruiterId: recruiter);
        var service = CreateService(db);

        await service.ChangeStatusAsync(recruiter, application.Id, new ChangeStatusRequest { Status = ApplicationStatus.InReview, Note = "pierwsza" });
        await service.ChangeStatusAsync(recruiter, application.Id, new ChangeStatusRequest { Status = ApplicationStatus.Interview, Note = "druga" });

        var response = await service.GetByIdAsync(recruiter, application.Id);
        Assert.Equal(
            [(ApplicationStatus?)ApplicationStatus.Submitted, ApplicationStatus.InReview],
            response!.History.Select(h => h.FromStatus));
        Assert.Equal(["pierwsza", "druga"], response.History.Select(h => h.Note));
        Assert.All(response.History, h => Assert.Equal(recruiter, h.ChangedBy));
    }

    [Fact]
    public async Task Withdraw_IsRecordedAsApplicantChange()
    {
        await using var db = CreateDb();
        var applicant = Guid.NewGuid();
        var application = await TestData.SeedApplicationAsync(db, applicantId: applicant);

        await CreateService(db).WithdrawAsync(applicant, application.Id);

        var change = await db.StatusChanges.SingleAsync();
        Assert.Equal(ApplicationStatus.Submitted, change.FromStatus);
        Assert.Equal(ApplicationStatus.Withdrawn, change.ToStatus);
        Assert.Equal(StatusChangeActor.Applicant, change.ChangedByRole);
    }

    [Fact]
    public async Task MyApplications_Rejected_ShowsUnmetRequirementsButNoNotes()
    {
        await using var db = CreateDb();
        var applicant = Guid.NewGuid();
        var recruiter = Guid.NewGuid();
        var application = await TestData.SeedApplicationAsync(db, applicantId: applicant, recruiterId: recruiter);
        db.Evaluations.Add(AiEvaluation(application.Id,
            ("C#", MatchLevel.Full, true), ("Kubernetes", MatchLevel.None, false), ("SQL", MatchLevel.Weak, true)));
        await db.SaveChangesAsync();

        await CreateService(db).ChangeStatusAsync(recruiter, application.Id,
            new ChangeStatusRequest { Status = ApplicationStatus.Rejected, Note = "wewnętrzna notatka" });

        var mine = Assert.Single(await CreateService(db).GetMyApplicationsAsync(applicant));
        Assert.Equal(["SQL", "Kubernetes"], mine.UnmetRequirements);
        Assert.Equal(ApplicationStatus.Rejected, mine.History.Last().ToStatus);
        Assert.DoesNotContain("wewnętrzna", JsonSerializer.Serialize(mine));
    }

    [Fact]
    public async Task MyApplications_NotRejected_ShowsNoUnmetRequirements()
    {
        await using var db = CreateDb();
        var applicant = Guid.NewGuid();
        var application = await TestData.SeedApplicationAsync(db, applicantId: applicant);
        db.Evaluations.Add(AiEvaluation(application.Id, ("SQL", MatchLevel.None, true)));
        await db.SaveChangesAsync();

        var mine = Assert.Single(await CreateService(db).GetMyApplicationsAsync(applicant));

        Assert.Empty(mine.UnmetRequirements);
    }

    [Fact]
    public async Task GetCandidate_ReturnsProfileAndCvIncludingDeletedCv()
    {
        await using var db = CreateDb();
        var recruiter = Guid.NewGuid();
        var application = await TestData.SeedApplicationAsync(db, recruiterId: recruiter);
        var profile = new UserProfileDto { Id = application.ApplicantId, Firstname = "Jan", Lastname = "Kowalski" };
        _users.Setup(u => u.GetProfileAsync(application.ApplicantId, It.IsAny<CancellationToken>())).ReturnsAsync(profile);
        _users.Setup(u => u.GetCvAsync(application.ApplicantId, application.CvId, true, It.IsAny<CancellationToken>()))
              .ReturnsAsync(TestData.Cv() with { FileName = "cv.pdf" });

        var candidate = await CreateService(db).GetCandidateAsync(recruiter, application.Id);

        Assert.Same(profile, candidate!.Profile);
        Assert.Equal("cv.pdf", candidate.Cv.FileName);
        Assert.Equal("Completed", candidate.Cv.ParseStatus);
        Assert.NotNull(candidate.Cv.Data);
        Assert.EndsWith($"/applications/{application.Id}/cv/file", candidate.Cv.DownloadUrl);
    }

    [Fact]
    public async Task GetCandidate_OtherRecruiter_ReturnsNullWithoutCallingUserService()
    {
        await using var db = CreateDb();
        var application = await TestData.SeedApplicationAsync(db);

        Assert.Null(await CreateService(db).GetCandidateAsync(Guid.NewGuid(), application.Id));
        _users.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task GetApplicantIds_ReturnsDistinctApplicantsOfThatRecruiter()
    {
        await using var db = CreateDb();
        var recruiter = Guid.NewGuid();
        var applicant = Guid.NewGuid();
        await TestData.SeedApplicationAsync(db, applicantId: applicant, recruiterId: recruiter);
        await TestData.SeedApplicationAsync(db, applicantId: applicant, recruiterId: recruiter);
        await TestData.SeedApplicationAsync(db, recruiterId: Guid.NewGuid());

        Assert.Equal([applicant], await CreateService(db).GetApplicantIdsAsync(recruiter));
    }

    [Fact]
    public async Task DeleteUserData_RemovesApplicantsApplicationsAndAnonymisesRecruiter()
    {
        await using var db = CreateDb();
        var applicant = Guid.NewGuid();
        var recruiter = Guid.NewGuid();
        await TestData.SeedApplicationAsync(db, applicantId: applicant);
        var other = await TestData.SeedApplicationAsync(db, recruiterId: recruiter);
        await CreateService(db).AddEvaluationAsync(recruiter, other.Id, TestData.EvaluationRequest());

        var service = CreateService(db);
        await service.DeleteUserDataAsync(applicant);
        await service.DeleteUserDataAsync(recruiter);

        Assert.Equal(other.Id, (await db.Applications.SingleAsync()).Id);
        Assert.Null((await db.Evaluations.SingleAsync()).EvaluatedBy);
    }

    [Fact]
    public async Task AiEvaluation_SendsCandidateWithoutPersonalData()
    {
        await using var db = CreateDb();
        var application = await TestData.SeedApplicationAsync(db);
        var requirement = TestData.Requirement("C#");
        var ai = new Mock<IAiServiceClient>();
        AiEvaluationRequest? sent = null;
        ai.Setup(a => a.EvaluateAsync(It.IsAny<AiEvaluationRequest>(), It.IsAny<CancellationToken>()))
          .Callback<AiEvaluationRequest, CancellationToken>((r, _) => sent = r)
          .ReturnsAsync(TestData.AiResult((requirement.Id, "full")));
        _offers.Setup(o => o.GetOfferAsync(It.IsAny<Guid>(), true, It.IsAny<CancellationToken>()))
               .ReturnsAsync(TestData.Offer(requirements: [requirement]));
        _users.Setup(u => u.GetCvAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), true, It.IsAny<CancellationToken>()))
              .ReturnsAsync(new CvDto
              {
                  ParseStatus = "Completed",
                  Data = JsonSerializer.SerializeToElement(new
                  {
                      fullName = "Jan Kowalski", email = "jan@example.com", phone = "123", location = "Kraków",
                      skills = new[] { "C#" }, workHistory = Array.Empty<object>(),
                      education = Array.Empty<object>(), languages = Array.Empty<object>()
                  })
              });

        await new AiEvaluationService(db, _offers.Object, _users.Object, ai.Object, NullLogger<AiEvaluationService>.Instance)
            .EvaluateAsync(application);

        var json = JsonSerializer.Serialize(sent!.Candidate);
        Assert.Contains("C#", json);
        Assert.DoesNotContain("Kowalski", json);
        Assert.DoesNotContain("jan@example.com", json);
        Assert.DoesNotContain("Kraków", json);
        Assert.Equal(AiEvaluationStatus.Completed, application.AiStatus);
    }

    [Fact]
    public async Task AiEvaluation_DeletedOffer_IsStillEvaluated()
    {
        await using var db = CreateDb();
        var application = await TestData.SeedApplicationAsync(db);
        var requirement = TestData.Requirement("C#");
        var ai = new Mock<IAiServiceClient>();
        ai.Setup(a => a.EvaluateAsync(It.IsAny<AiEvaluationRequest>(), It.IsAny<CancellationToken>()))
          .ReturnsAsync(TestData.AiResult((requirement.Id, "full")));
        _offers.Setup(o => o.GetOfferAsync(It.IsAny<Guid>(), true, It.IsAny<CancellationToken>()))
               .ReturnsAsync(TestData.Offer(requirements: [requirement]) with { DeletedAt = DateTime.UtcNow });
        _users.Setup(u => u.GetCvAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), true, It.IsAny<CancellationToken>()))
              .ReturnsAsync(TestData.Cv());

        await new AiEvaluationService(db, _offers.Object, _users.Object, ai.Object, NullLogger<AiEvaluationService>.Instance)
            .EvaluateAsync(application);

        Assert.Equal(AiEvaluationStatus.Completed, application.AiStatus);
        Assert.Equal(100, application.AiScore);
    }

    private static Evaluation AiEvaluation(Guid applicationId, params (string Name, MatchLevel Level, bool Required)[] items) => new()
    {
        Id = Guid.NewGuid(),
        ApplicationId = applicationId,
        Source = EvaluationSource.AI,
        CreatedAt = DateTime.UtcNow,
        Breakdown = items.Select(i => new RequirementAssessment
        {
            RequirementId = Guid.NewGuid(),
            Name = i.Name,
            Weight = 1,
            IsRequired = i.Required,
            Level = i.Level
        }).ToList()
    };
}
