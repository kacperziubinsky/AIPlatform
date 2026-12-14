using Recruitment.Data;
using Recruitment.DTOs;
using Recruitment.Models;
using Recruitment.Models.Enums;

namespace Recruitment.Services;

public class AiEvaluationService : IAiEvaluationService
{
    public const int MaxAttempts = 5;
    private const int MaxSummaryLength = 2000;
    private const int MaxErrorLength = 1000;

    private static readonly TimeSpan CvNotReadyDelay = TimeSpan.FromSeconds(30);
    public static readonly TimeSpan BaseRetryDelay = TimeSpan.FromSeconds(30);
    public static readonly TimeSpan MaxRetryDelay = TimeSpan.FromMinutes(30);

    public static TimeSpan GetRetryDelay(int failedAttempts)
    {
        var exponent = Math.Clamp(failedAttempts - 1, 0, 30);
        var delay = BaseRetryDelay * Math.Pow(2, exponent);
        return delay < MaxRetryDelay ? delay : MaxRetryDelay;
    }

    private readonly RecruitmentDbContext _context;
    private readonly IOfferServiceClient _offers;
    private readonly IUserServiceClient _users;
    private readonly IAiServiceClient _ai;
    private readonly ILogger<AiEvaluationService> _logger;

    public AiEvaluationService(
        RecruitmentDbContext context,
        IOfferServiceClient offers,
        IUserServiceClient users,
        IAiServiceClient ai,
        ILogger<AiEvaluationService> logger)
    {
        _context = context;
        _offers = offers;
        _users = users;
        _ai = ai;
        _logger = logger;
    }

    public async Task EvaluateAsync(JobApplication application, CancellationToken ct = default)
    {
        try
        {
            await RunAsync(application, ct);
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            application.AiAttempts++;
            _logger.LogWarning(ex, "AI evaluation of application {ApplicationId} failed (attempt {Attempt}/{MaxAttempts})",
                application.Id, application.AiAttempts, MaxAttempts);

            if (application.AiAttempts >= MaxAttempts)
                Fail(application, $"Evaluation failed after {MaxAttempts} attempts: {ex.Message}");
            else
                Postpone(application, GetRetryDelay(application.AiAttempts));
        }

        application.UpdatedAt = DateTime.UtcNow;
    }

    private async Task RunAsync(JobApplication application, CancellationToken ct)
    {
        var offer = await _offers.GetOfferAsync(application.OfferId, includeDeleted: true, ct);
        if (offer is null)
        {
            Fail(application, "Offer no longer exists.");
            return;
        }

        application.OfferTitle = offer.Title;
        application.OfferCompany = offer.Company;

        var cv = await _users.GetCvAsync(application.ApplicantId, application.CvId, includeDeleted: true, ct);
        if (cv is null)
        {
            Fail(application, "CV not found.");
            return;
        }

        if (cv.ParseStatus is "Pending" or "Processing")
        {
            Postpone(application, CvNotReadyDelay);
            return;
        }

        if (cv.ParseStatus != "Completed" || cv.Data is null)
        {
            Fail(application, $"CV could not be parsed: {cv.ParseError}");
            return;
        }

        var requirements = GetRequirements(offer);
        if (requirements.Count == 0)
        {
            Fail(application, "Offer has no requirements or stack to evaluate against.");
            return;
        }

        var result = await _ai.EvaluateAsync(new AiEvaluationRequest(
            new AiOfferDto(
                offer.Title,
                offer.Description,
                offer.Experience.ToString(),
                requirements.Select(r => new AiRequirementDto(r.Id, r.Name, r.Description)).ToList()),
            AiCandidateDto.FromParsedCv(cv.Data.Value), application.AiComment), ct);

        var answers = result.Assessments.ToDictionary(a => a.RequirementId);

        var breakdown = requirements.Select(r =>
        {
            var answer = answers.GetValueOrDefault(r.Id)
                         ?? throw new InvalidOperationException($"AI response is missing requirement '{r.Name}'.");

            if (!Enum.TryParse<MatchLevel>(answer.Level, ignoreCase: true, out var level))
                throw new InvalidOperationException($"AI response has unknown level '{answer.Level}'.");

            return new RequirementAssessment
            {
                RequirementId = r.Id,
                Name = r.Name,
                Weight = r.Weight,
                IsRequired = r.IsRequired,
                Level = level,
                Evidence = answer.Evidence
            };
        }).ToList();

        var score = ScoreCalculator.Calculate(breakdown);

        _context.Evaluations.Add(new Evaluation
        {
            Id = Guid.NewGuid(),
            ApplicationId = application.Id,
            Score = score,
            Comment = Truncate(result.Summary, MaxSummaryLength),
            Source = EvaluationSource.AI,
            Breakdown = breakdown,
            CreatedAt = DateTime.UtcNow
        });

        application.AiScore = score;
        application.AiStatus = AiEvaluationStatus.Completed;
        application.AiError = null;
        application.AiNextAttemptAt = null;

        _logger.LogInformation("Application {ApplicationId} evaluated by AI with score {Score}", application.Id, score);
    }

    private static List<OfferRequirementDto> GetRequirements(OfferDto offer)
    {
        if (offer.Requirements.Count > 0)
            return offer.Requirements;

        return offer.Stack
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Select(s => new OfferRequirementDto { Id = Guid.NewGuid(), Name = s.Trim(), Weight = 1 })
            .ToList();
    }

    private static void Postpone(JobApplication application, TimeSpan delay)
    {
        application.AiStatus = AiEvaluationStatus.Pending;
        application.AiNextAttemptAt = DateTime.UtcNow + delay;
    }

    private void Fail(JobApplication application, string error)
    {
        _logger.LogError("AI evaluation of application {ApplicationId} gave up: {Error}", application.Id, error);

        application.AiStatus = AiEvaluationStatus.Failed;
        application.AiError = Truncate(error, MaxErrorLength);
        application.AiNextAttemptAt = null;
    }

    private static string? Truncate(string? value, int maxLength) =>
        value is null || value.Length <= maxLength ? value : value[..maxLength];
}
