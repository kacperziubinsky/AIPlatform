using Microsoft.EntityFrameworkCore;
using User.Data;
using User.Models;
using User.Models.Enums;
using User.Services;

namespace User.Workers;

public class CvParsingWorker(IServiceScopeFactory scopeFactory, ILogger<CvParsingWorker> logger) : BackgroundService
{
    public const int MaxAttempts = 5;
    public static readonly TimeSpan BaseRetryDelay = TimeSpan.FromSeconds(30);
    public static readonly TimeSpan MaxRetryDelay = TimeSpan.FromMinutes(30);

    public static TimeSpan GetRetryDelay(int failedAttempts)
    {
        var exponent = Math.Clamp(failedAttempts - 1, 0, 30);
        var delay = BaseRetryDelay * Math.Pow(2, exponent);
        return delay < MaxRetryDelay ? delay : MaxRetryDelay;
    }
    private const int MaxErrorLength = 1000;

    public static readonly TimeSpan ProcessingTimeout = TimeSpan.FromMinutes(15);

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
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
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

        var claim = await TryClaimNextAsync(db, ct);
        if (claim is null)
            return false;

        var (cv, abandoned) = claim.Value;
        if (abandoned && !RecoverAbandoned(cv, logger))
        {
            await db.SaveChangesAsync(ct);
            return true;
        }

        try
        {
            await ParseAsync(cv, storage, parser, logger, ct);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            cv.ParseStatus = CvParseStatus.Pending;
            cv.NextParseAttemptAt = null;
            await db.SaveChangesAsync(CancellationToken.None);
            throw;
        }

        await db.SaveChangesAsync(ct);
        return true;
    }

    public static async Task<(CV Cv, bool Abandoned)?> TryClaimNextAsync(UserDbContext db, CancellationToken ct)
    {
        while (true)
        {
            var now = DateTime.UtcNow;
            var candidate = await db.CVs
                .AsNoTracking()
                .Where(c => (c.ParseStatus == CvParseStatus.Pending
                             && c.DeletedAt == null
                             && (c.NextParseAttemptAt == null || c.NextParseAttemptAt <= now))
                            || (c.ParseStatus == CvParseStatus.Processing
                                && (c.NextParseAttemptAt == null || c.NextParseAttemptAt <= now)))
                .OrderBy(c => c.UploadedAt)
                .Select(c => new { c.Id, c.ParseStatus, c.NextParseAttemptAt })
                .FirstOrDefaultAsync(ct);

            if (candidate is null)
                return null;

            var leaseUntil = now + ProcessingTimeout;
            var claimed = await db.CVs
                .Where(c => c.Id == candidate.Id
                            && c.ParseStatus == candidate.ParseStatus
                            && c.NextParseAttemptAt == candidate.NextParseAttemptAt)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.ParseStatus, CvParseStatus.Processing)
                    .SetProperty(c => c.NextParseAttemptAt, leaseUntil), ct);

            if (claimed == 0)
                continue;

            var cv = await db.CVs.FirstAsync(c => c.Id == candidate.Id, ct);
            return (cv, candidate.ParseStatus == CvParseStatus.Processing);
        }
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
        catch (Exception ex) when (!ct.IsCancellationRequested)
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
                cv.NextParseAttemptAt = DateTime.UtcNow + GetRetryDelay(cv.ParseAttempts);
            }
        }
    }

    public static bool RecoverAbandoned(CV cv, ILogger logger)
    {
        cv.ParseAttempts++;
        logger.LogWarning("CV {CvId} was left in Processing; recovering (attempt {Attempt}/{MaxAttempts})",
            cv.Id, cv.ParseAttempts, MaxAttempts);

        if (cv.DeletedAt != null)
        {
            Fail(cv, "CV was deleted before it could be parsed.");
            return false;
        }

        if (cv.ParseAttempts >= MaxAttempts)
        {
            Fail(cv, $"Parsing was interrupted {MaxAttempts} times.");
            return false;
        }

        return true;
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
