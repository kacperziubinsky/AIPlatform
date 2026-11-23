using Microsoft.EntityFrameworkCore;
using Recruitment.Data;
using Recruitment.Models.Enums;
using Recruitment.Services;

namespace Recruitment.Workers;


public class AiEvaluationWorker(IServiceScopeFactory scopeFactory, ILogger<AiEvaluationWorker> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(10);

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
            catch (Exception ex)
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

        var now = DateTime.UtcNow;
        var application = await db.Applications
            .Where(a => a.AiStatus == AiEvaluationStatus.Pending
                        && a.Status != ApplicationStatus.Withdrawn
                        && (a.AiNextAttemptAt == null || a.AiNextAttemptAt <= now))
            .OrderBy(a => a.CreatedAt)
            .FirstOrDefaultAsync(ct);

        if (application is null)
            return false;

        application.AiStatus = AiEvaluationStatus.Processing;
        await db.SaveChangesAsync(ct);

        await evaluator.EvaluateAsync(application, ct);
        await db.SaveChangesAsync(ct);
        return true;
    }
}
