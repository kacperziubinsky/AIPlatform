using Microsoft.EntityFrameworkCore;
using User.Data;
using User.Models;
using User.Models.Enums;
using User.Services;

namespace User.Workers;

public class CvParsingWorker(IServiceScopeFactory scopeFactory, ILogger<CvParsingWorker> logger) : BackgroundService
{
    public const int MaxAttempts = 5;
    public static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(30);
    private const int MaxErrorLength = 1000;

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
                logger.LogError(ex, "CV parsing loop failed");
            }

            await Task.Delay(PollInterval, stoppingToken);
        }
    }

    private async Task<bool> ProcessNextAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<UserDbContext>();
        var storage = scope.ServiceProvider.GetRequiredService<IFileStorage>();
        var parser = scope.ServiceProvider.GetRequiredService<ICvParserClient>();

        var now = DateTime.UtcNow;
        var cv = await db.CVs
            .Where(c => c.ParseStatus == CvParseStatus.Pending
                        && c.DeletedAt == null
                        && (c.NextParseAttemptAt == null || c.NextParseAttemptAt <= now))
            .OrderBy(c => c.UploadedAt)
            .FirstOrDefaultAsync(ct);

        if (cv is null)
            return false;

        cv.ParseStatus = CvParseStatus.Processing;
        await db.SaveChangesAsync(ct);

        await ParseAsync(cv, storage, parser, logger, ct);
        await db.SaveChangesAsync(ct);
        return true;
    }

    public static async Task ParseAsync(CV cv, IFileStorage storage, ICvParserClient parser, ILogger logger, CancellationToken ct)
    {
        try
        {
            await using var file = await storage.OpenReadAsync(cv.StorageKey)
                                   ?? throw new CvRejectedException("Stored CV file is missing.");

            var (data, rawJson) = await parser.ParseAsync(file, cv.FileName, ct);

            cv.ParsedData = data;
            cv.RawAiJson = rawJson;
            cv.ParseStatus = CvParseStatus.Completed;
            cv.ParseError = null;
            cv.NextParseAttemptAt = null;
            cv.ParsedAt = DateTime.UtcNow;

            logger.LogInformation("CV {CvId} parsed", cv.Id);
        }
        catch (CvRejectedException ex)
        {
            logger.LogWarning("CV {CvId} was rejected: {Error}", cv.Id, ex.Message);
            Fail(cv, ex.Message);
        }
        catch (Exception ex)
        {
            cv.ParseAttempts++;
            logger.LogWarning(ex, "Parsing CV {CvId} failed (attempt {Attempt}/{MaxAttempts})",
                cv.Id, cv.ParseAttempts, MaxAttempts);

            if (cv.ParseAttempts >= MaxAttempts)
            {
                logger.LogError("Giving up on CV {CvId} after {MaxAttempts} attempts", cv.Id, MaxAttempts);
                Fail(cv, $"Parsing failed after {MaxAttempts} attempts: {ex.Message}");
            }
            else
            {
                cv.ParseStatus = CvParseStatus.Pending;
                cv.ParseError = Truncate(ex.Message);
                cv.NextParseAttemptAt = DateTime.UtcNow + RetryDelay;
            }
        }
    }

    private static void Fail(CV cv, string error)
    {
        cv.ParseStatus = CvParseStatus.Failed;
        cv.ParseError = Truncate(error);
        cv.NextParseAttemptAt = null;
        cv.ParsedAt = DateTime.UtcNow;
    }

    private static string Truncate(string value) => value.Length <= MaxErrorLength ? value : value[..MaxErrorLength];
}
