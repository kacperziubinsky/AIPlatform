using Microsoft.EntityFrameworkCore;
using Recruitment.Data;
using Recruitment.Models;
using Recruitment.Models.Enums;
using Recruitment.Services;

namespace Recruitment.Workers;


public class AiEvaluationWorker(IServiceScopeFactory scopeFactory, ILogger<AiEvaluationWorker> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(10);

    public static readonly TimeSpan ProcessingTimeout = TimeSpan.FromMinutes(15);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                while (await ProcessNextAsync(stoppingToken))
                {
                }
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "AI evaluation loop failed");
            }

            await Task.Delay(PollInterval, stoppingToken);
        }
    }

    private async Task<bool> ProcessNextAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<RecruitmentDbContext>();
        var evaluator = scope.ServiceProvider.GetRequiredService<IAiEvaluationService>();

        var claim = await TryClaimNextAsync(db, ct);
        if (claim is null)
            return false;

        var (application, abandoned) = claim.Value;
        if (abandoned && !RecoverAbandoned(application))
        {
            await db.SaveChangesAsync(ct);
            return true;
        }

        try
        {
            await evaluator.EvaluateAsync(application, ct);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            application.AiStatus = AiEvaluationStatus.Pending;
            application.AiNextAttemptAt = null;
            await db.SaveChangesAsync(CancellationToken.None);
            throw;
        }

        await db.SaveChangesAsync(ct);
        return true;
    }

    public static async Task<(JobApplication Application, bool Abandoned)?> TryClaimNextAsync(
        RecruitmentDbContext db, CancellationToken ct)
    {
        while (true)
        {
            var now = DateTime.UtcNow;
            var candidate = await db.Applications
                .AsNoTracking()
                .Where(a => (a.AiStatus == AiEvaluationStatus.Pending
                             || a.AiStatus == AiEvaluationStatus.Processing)
                            && a.Status != ApplicationStatus.Withdrawn
                            && (a.AiNextAttemptAt == null || a.AiNextAttemptAt <= now))
                .OrderBy(a => a.CreatedAt)
                .Select(a => new { a.Id, a.AiStatus, a.AiNextAttemptAt })
                .FirstOrDefaultAsync(ct);

            if (candidate is null)
                return null;

            var leaseUntil = now + ProcessingTimeout;
            var claimed = await db.Applications
                .Where(a => a.Id == candidate.Id
                            && a.AiStatus == candidate.AiStatus
                            && a.AiNextAttemptAt == candidate.AiNextAttemptAt)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(a => a.AiStatus, AiEvaluationStatus.Processing)
                    .SetProperty(a => a.AiNextAttemptAt, leaseUntil), ct);

            if (claimed == 0)
                continue;

            var application = await db.Applications.FirstAsync(a => a.Id == candidate.Id, ct);
            return (application, candidate.AiStatus == AiEvaluationStatus.Processing);
        }
    }

    private bool RecoverAbandoned(JobApplication application)
    {
        application.AiAttempts++;
        logger.LogWarning("Application {ApplicationId} was left in Processing; recovering (attempt {Attempt}/{MaxAttempts})",
            application.Id, application.AiAttempts, AiEvaluationService.MaxAttempts);

        if (application.AiAttempts < AiEvaluationService.MaxAttempts)
            return true;

        application.AiStatus = AiEvaluationStatus.Failed;
        application.AiError = $"Evaluation was interrupted {AiEvaluationService.MaxAttempts} times.";
        application.AiNextAttemptAt = null;
        application.UpdatedAt = DateTime.UtcNow;
        return false;
    }
}
