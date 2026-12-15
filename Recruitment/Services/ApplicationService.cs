using Microsoft.EntityFrameworkCore;
using Recruitment.Data;
using Recruitment.DTOs;
using Recruitment.Models;
using Recruitment.Models.Enums;

namespace Recruitment.Services;

public class ApplicationService : IApplicationService
{
    private readonly RecruitmentDbContext _context;
    private readonly IOfferServiceClient _offers;
    private readonly IUserServiceClient _users;
    private readonly IAiServiceClient _ai;

    public ApplicationService(RecruitmentDbContext context, IOfferServiceClient offers, IUserServiceClient users,
        IAiServiceClient ai)
    {
        _context = context;
        _offers = offers;
        _users = users;
        _ai = ai;
    }

    public async Task<ApplicationResponse?> CreateAsync(Guid applicantId, CreateApplicationRequest request)
    {
        var alreadyApplied = await _context.Applications
            .AnyAsync(a => a.OfferId == request.OfferId && a.ApplicantId == applicantId);

        if (alreadyApplied)
            return null;

        var offer = await _offers.GetOfferAsync(request.OfferId)
                    ?? throw new KeyNotFoundException("Offer not found.");

        if (offer.EndDate <= DateTime.UtcNow)
            throw new InvalidOperationException("This offer is no longer accepting applications.");

        _ = await _users.GetCvAsync(applicantId, request.CvId)
            ?? throw new KeyNotFoundException("CV not found.");

        var now = DateTime.UtcNow;
        var application = new JobApplication
        {
            Id = Guid.NewGuid(),
            OfferId = request.OfferId,
            ApplicantId = applicantId,
            CvId = request.CvId,
            RecruiterId = offer.AuthorId,
            OfferTitle = offer.Title,
            OfferCompany = offer.Company,
            CoverLetter = request.CoverLetter,
            Status = ApplicationStatus.Submitted,
            CreatedAt = now,
            UpdatedAt = now
        };

        application.StatusHistory.Add(NewChange(application, null, applicantId, StatusChangeActor.Applicant, null, now));
        _context.Applications.Add(application);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return null;
        }

        return new ApplicationResponse(application.Id, application.OfferId, application.Status, application.CreatedAt);
    }

    public async Task<List<MyApplicationResponse>> GetMyApplicationsAsync(Guid applicantId)
    {
        var applications = await _context.Applications
            .AsNoTracking()
            .Include(a => a.StatusHistory)
            .Include(a => a.Evaluations)
            .Where(a => a.ApplicantId == applicantId)
            .OrderByDescending(a => a.CreatedAt)
            .AsSplitQuery()
            .ToListAsync();

        return applications.Select(a => new MyApplicationResponse(
                a.Id,
                a.OfferId,
                a.OfferTitle,
                a.OfferCompany,
                a.Status,
                a.CreatedAt,
                a.UpdatedAt,
                a.StatusHistory
                    .OrderBy(h => h.ChangedAt)
                    .Select(h => new ApplicantStatusChangeResponse(h.FromStatus, h.ToStatus, h.ChangedAt))
                    .ToList(),
                a.Status == ApplicationStatus.Rejected ? UnmetRequirements(a) : []))
            .ToList();
    }

    public async Task<bool> WithdrawAsync(Guid applicantId, Guid applicationId)
    {
        var application = await _context.Applications
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.ApplicantId == applicantId);

        if (application is null)
            return false;

        if (ApplicationStatusRules.IsFinal(application.Status))
            throw new InvalidOperationException($"Application is already {application.Status} and can't be withdrawn.");

        ChangeStatus(application, ApplicationStatus.Withdrawn, applicantId, StatusChangeActor.Applicant, null);

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<RecruiterApplicationResponse>> GetForOfferAsync(Guid recruiterId, Guid offerId)
    {
        var applications = await _context.Applications
            .AsNoTracking()
            .Include(a => a.Evaluations)
            .Include(a => a.StatusHistory)
            .Where(a => a.OfferId == offerId && a.RecruiterId == recruiterId)
            .OrderByDescending(a => a.AiScore.HasValue)
            .ThenByDescending(a => a.AiScore)
            .ThenByDescending(a => a.CreatedAt)
            .AsSplitQuery()
            .ToListAsync();

        return applications.Select(ToRecruiterResponse).ToList();
    }

    public async Task<RecruiterApplicationResponse?> GetByIdAsync(Guid recruiterId, Guid applicationId)
    {
        var application = await _context.Applications
            .AsNoTracking()
            .Include(a => a.Evaluations)
            .Include(a => a.StatusHistory)
            .AsSplitQuery()
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.RecruiterId == recruiterId);

        return application is null ? null : ToRecruiterResponse(application);
    }

    public async Task<CandidateResponse?> GetCandidateAsync(Guid recruiterId, Guid applicationId, CancellationToken ct = default)
    {
        var application = await _context.Applications.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.RecruiterId == recruiterId, ct);

        if (application is null)
            return null;

        var profileTask = _users.GetProfileAsync(application.ApplicantId, ct);
        var cvTask = _users.GetCvAsync(application.ApplicantId, application.CvId, includeDeleted: true, ct);
        await Task.WhenAll(profileTask, cvTask);

        var cv = cvTask.Result;

        return new CandidateResponse(
            application.ApplicantId,
            profileTask.Result,
            new CandidateCvResponse(
                application.CvId,
                cv?.FileName,
                cv?.UploadedAt,
                cv?.ParseStatus ?? "Deleted",
                cv?.ParseError,
                cv?.Data,
                IsDeleted: cv is null,
                DownloadUrl: $"/recruitment/api/applications/{application.Id}/cv/file"));
    }

    public async Task<CvFileDto?> GetCvFileAsync(Guid recruiterId, Guid applicationId, CancellationToken ct = default)
    {
        var application = await _context.Applications.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.RecruiterId == recruiterId, ct);

        return application is null
            ? null
            : await _users.GetCvFileAsync(application.ApplicantId, application.CvId, ct);
    }

    public async Task<bool> ChangeStatusAsync(Guid recruiterId, Guid applicationId, ChangeStatusRequest request)
    {
        var application = await FindOwnedAsync(recruiterId, applicationId);

        if (application is null)
            return false;

        if (!ApplicationStatusRules.CanRecruiterChange(application.Status, request.Status))
            throw new InvalidOperationException($"Can't change status from {application.Status} to {request.Status}.");

        ChangeStatus(application, request.Status, recruiterId, StatusChangeActor.Recruiter, request.Note);
        application.RecruiterNote = request.Note;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<EvaluationResponse?> AddEvaluationAsync(Guid recruiterId, Guid applicationId, CreateEvaluationRequest request)
    {
        var exists = await _context.Applications.AnyAsync(a => a.Id == applicationId && a.RecruiterId == recruiterId);

        if (!exists)
            return null;

        var evaluation = new Evaluation
        {
            Id = Guid.NewGuid(),
            ApplicationId = applicationId,
            Score = request.Score,
            Comment = request.Comment,
            Source = EvaluationSource.Recruiter,
            EvaluatedBy = recruiterId,
            CreatedAt = DateTime.UtcNow
        };

        _context.Evaluations.Add(evaluation);
        await _context.SaveChangesAsync();

        return ToEvaluationResponse(evaluation);
    }

    public async Task<bool> RequestAiEvaluationAsync(Guid recruiterId, Guid applicationId, string? comment)
    {
        var application = await FindOwnedAsync(recruiterId, applicationId);

        if (application is null)
            return false;

        application.AiComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        application.AiStatus = AiEvaluationStatus.Pending;
        application.AiAttempts = 0;
        application.AiError = null;
        application.AiNextAttemptAt = null;
        application.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<CvAnalysisResponse?> AnalyseCvAsync(Guid offerId, IFormFile file, CancellationToken ct = default)
    {
        var offer = await _offers.GetOfferAsync(offerId, ct: ct);
        return offer is null ? null : await _ai.AnalyseCvAsync(offer, file, ct);
    }

    public async Task<List<Guid>> GetApplicantIdsAsync(Guid recruiterId) =>
        await _context.Applications
            .AsNoTracking()
            .Where(a => a.RecruiterId == recruiterId)
            .Select(a => a.ApplicantId)
            .Distinct()
            .ToListAsync();

    public async Task DeleteUserDataAsync(Guid userId)
    {
        var applications = await _context.Applications.Where(a => a.ApplicantId == userId).ToListAsync();
        _context.Applications.RemoveRange(applications);

        var evaluations = await _context.Evaluations.Where(e => e.EvaluatedBy == userId).ToListAsync();
        foreach (var evaluation in evaluations)
            evaluation.EvaluatedBy = null;

        var changes = await _context.StatusChanges
            .Where(h => h.ChangedBy == userId && h.ChangedByRole == StatusChangeActor.Recruiter)
            .ToListAsync();
        foreach (var change in changes)
            change.ChangedBy = Guid.Empty;

        await _context.SaveChangesAsync();
    }

    private Task<JobApplication?> FindOwnedAsync(Guid recruiterId, Guid applicationId) =>
        _context.Applications.FirstOrDefaultAsync(a => a.Id == applicationId && a.RecruiterId == recruiterId);

    private void ChangeStatus(JobApplication application, ApplicationStatus to, Guid by, StatusChangeActor role, string? note)
    {
        var now = DateTime.UtcNow;
        _context.StatusChanges.Add(NewChange(application, application.Status, by, role, note, now, to));

        application.Status = to;
        application.UpdatedAt = now;
    }

    private static ApplicationStatusChange NewChange(
        JobApplication application, ApplicationStatus? from, Guid by, StatusChangeActor role, string? note,
        DateTime at, ApplicationStatus? to = null) => new()
    {
        Id = Guid.NewGuid(),
        ApplicationId = application.Id,
        FromStatus = from,
        ToStatus = to ?? application.Status,
        ChangedBy = by,
        ChangedByRole = role,
        Note = note,
        ChangedAt = at
    };

    private static List<string> UnmetRequirements(JobApplication application) =>
        application.Evaluations
            .Where(e => e.Source == EvaluationSource.AI)
            .OrderByDescending(e => e.CreatedAt)
            .FirstOrDefault()?
            .Breakdown
            .Where(b => b.Level is MatchLevel.None or MatchLevel.Weak)
            .OrderByDescending(b => b.IsRequired)
            .ThenByDescending(b => b.Weight)
            .Select(b => b.Name)
            .ToList() ?? [];

    private static RecruiterApplicationResponse ToRecruiterResponse(JobApplication a) =>
        new(
            a.Id,
            a.OfferId,
            a.ApplicantId,
            a.CvId,
            a.CoverLetter,
            a.Status,
            a.AiStatus,
            a.AiScore,
            a.AiError,
            a.Evaluations
                .OrderByDescending(e => e.CreatedAt)
                .Select(ToEvaluationResponse)
                .ToList(),
            a.StatusHistory
                .OrderBy(h => h.ChangedAt)
                .Select(h => new StatusChangeResponse(h.FromStatus, h.ToStatus, h.ChangedBy, h.ChangedByRole, h.Note, h.ChangedAt))
                .ToList(),
            a.CreatedAt);

    private static EvaluationResponse ToEvaluationResponse(Evaluation e) =>
        new(
            e.Id,
            e.Score,
            e.Comment,
            e.Source,
            e.Breakdown
                .Select(b => new RequirementAssessmentResponse(b.RequirementId, b.Name, b.Weight, b.IsRequired, b.Level, b.Evidence))
                .ToList(),
            e.CreatedAt);

    private static bool IsUniqueViolation(DbUpdateException ex) =>
        ex.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation };
}
