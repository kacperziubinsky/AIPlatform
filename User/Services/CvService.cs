using Microsoft.EntityFrameworkCore;
using User.Data;
using User.DTOs;
using User.Models;
using User.Models.Enums;

namespace User.Services;

public class CvService : ICvService
{
    private readonly UserDbContext _context;
    private readonly IFileStorage _storage;

    
    public CvService(UserDbContext context, IFileStorage storage)
    {
        _context = context;
        _storage = storage;
    }

    public async Task<bool> UploadCvAsync(IFormFile? file, Guid userId)
    {
        if (file == null || file.Length == 0 || file.Length > 5 * 1024 * 1024)
        {
            return false;
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".pdf" && extension != ".docx")
        {
            return false;
        }

        string storageKey;

        await using (var stream = file.OpenReadStream())
            storageKey = await _storage.SaveAsync(stream, extension);

        var cv = new CV
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            FileName = Path.GetFileName(file.FileName),
            StorageKey = storageKey,
            ContentType = extension == ".pdf"
                ? "application/pdf"
                : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            UploadedAt = DateTime.UtcNow,
            AiConsentAt = DateTime.UtcNow,
            ParseStatus = CvParseStatus.Pending
        };
        
        _context.CVs.Add(cv);
        
        await _context.SaveChangesAsync();
        
        return true;
    }

    public async Task<IReadOnlyList<CvItemResponse>> GetCvsAsync(Guid userId)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("User id is invalid", nameof(userId));
        }

        var cvs = await _context.CVs
            .AsNoTracking()
            .Where(c => c.UserId == userId && c.DeletedAt == null)
            .OrderByDescending(c => c.UploadedAt)
            .Select(c => new CvItemResponse
            {
                Id = c.Id,
                FileName = c.FileName,
                UploadedAt = c.UploadedAt,
                ParseStatus = c.ParseStatus.ToString(),
                ParseError = c.ParseError
            })
            .ToListAsync();

        return cvs;
    }

    public async Task<CvDetailsResponse?> GetCvAsync(Guid userId, Guid cvId, bool includeDeleted = false)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("User id is invalid", nameof(userId));
        }

        var cv = await _context.CVs.AsNoTracking().FirstOrDefaultAsync(c =>
            c.UserId == userId && c.Id == cvId && (includeDeleted || c.DeletedAt == null));

        if (cv is null)
        {
            return null;
        }

        return new CvDetailsResponse
        {
            Id = cv.Id,
            FileName = cv.FileName,
            UploadedAt = cv.UploadedAt,
            ParseStatus = cv.ParseStatus.ToString(),
            ParseError = cv.ParseError,
            Data = cv.ParseStatus == CvParseStatus.Completed && cv.ParsedData is not null
                ? ToCvResponse(cv.ParsedData)
                : null
        };
    }

    private static CvResponse ToCvResponse(ParsedCvData data)
    {
        return new CvResponse()
        {
            FullName = data.FullName,
            Email = data.Email,
            Phone = data.Phone,
            Location = data.Location,
            Skills = data.Skills,
            WorkHistory = data.WorkHistory,
            Education = data.Education,
            Languages = data.Languages,
        };
    }

    public async Task<bool> DeleteCvAsync(Guid userId, Guid cvId)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("User id is invalid", nameof(userId));
        }

        if (cvId == Guid.Empty)
        {
            throw new ArgumentException("Cv id is invalid", nameof(cvId));
        }
        
        var cv = await _context.CVs.FirstOrDefaultAsync(c => c.Id == cvId && c.UserId == userId && c.DeletedAt == null);

        if (cv is null)
        {
            return false;
        }

        cv.DeletedAt = DateTime.UtcNow;

        if (cv.ParseStatus == CvParseStatus.Pending)
        {
            cv.ParseStatus = CvParseStatus.Failed;
            cv.ParseError = "CV was deleted before it could be parsed.";
        }

        await _context.SaveChangesAsync();

        await _storage.DeleteAsync(cv.StorageKey);

        return true;
    }

    public async Task<CvFile?> OpenCvFileAsync(Guid userId, Guid cvId)
    {
        var cv = await _context.CVs.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == cvId && c.UserId == userId && c.DeletedAt == null);

        if (cv is null)
            return null;

        var stream = await _storage.OpenReadAsync(cv.StorageKey);
        if (stream is null)
            return null;

        var contentType = string.IsNullOrEmpty(cv.ContentType) ? "application/octet-stream" : cv.ContentType;
        return new CvFile(stream, cv.FileName, contentType);
    }

    public async Task<bool> RetryParsingAsync(Guid userId, Guid cvId)
    {
        var cv = await _context.CVs.FirstOrDefaultAsync(c => c.Id == cvId && c.UserId == userId && c.DeletedAt == null);

        if (cv is null)
            return false;

        if (cv.ParseStatus != CvParseStatus.Failed)
            throw new InvalidOperationException($"CV is {cv.ParseStatus}; only failed CVs can be parsed again.");

        cv.ParseStatus = CvParseStatus.Pending;
        cv.ParseAttempts = 0;
        cv.NextParseAttemptAt = null;
        cv.ParseError = null;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteUserDataAsync(Guid userId)
    {
        var profile = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        var cvs = await _context.CVs.Where(c => c.UserId == userId).ToListAsync();

        if (profile is null && cvs.Count == 0)
            return false;

        _context.CVs.RemoveRange(cvs);
        if (profile is not null)
            _context.Users.Remove(profile);

        await _context.SaveChangesAsync();

        foreach (var cv in cvs)
            await _storage.DeleteAsync(cv.StorageKey);

        return true;
    }
}
