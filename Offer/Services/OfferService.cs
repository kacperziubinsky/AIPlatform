using Microsoft.EntityFrameworkCore;
using Offer.Data;
using Offer.DTOs;
using Offer.Models;
using Offer.Models.Enums;

namespace Offer.Services;

public class OfferService : IOfferService
{
    private readonly OfferDbContext _dbContext;

    public OfferService(OfferDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<OfferResponse> CreateOfferAsync(CreateOfferRequest request, Guid userId)
    {
        ValidateOfferData(request.Title, request.Description, request.Company, request.Location, request.Category, request.Experience, request.WorkMode, request.StartDate, request.EndDate, validateStartDate: true);
        ValidateSalary(request.SalaryMin, request.SalaryMax, request.SalaryType);

        var offer = new JobOffer
        {
            Id = Guid.NewGuid(),
            AuthorId = userId,
            Title = request.Title,
            Description = request.Description,
            SalaryMin = request.SalaryMin,
            SalaryMax = request.SalaryMax,
            SalaryType = request.SalaryType,
            Category = request.Category,
            Stack = request.Stack ?? new List<string>(),
            Requirements = MapRequirements(request.Requirements),
            Experience = request.Experience,
            WorkMode = request.WorkMode,
            Location = NormalizeLocation(request.Location),
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Company = request.Company,
            CreatedOn = DateTime.UtcNow,
        };

        _dbContext.Offers.Add(offer);
        await _dbContext.SaveChangesAsync();

        return MapToOfferResponse(offer);
    }

    public async Task<PagedResponse<OfferResponse>> GetOffersAsync(OfferFilterRequest? filter)
    {
        filter ??= new OfferFilterRequest();

        var page = Math.Max(filter.Page, 1);
        var pageSize = filter.PageSize is > 0 and <= OfferFilterRequest.MaxPageSize
            ? filter.PageSize
            : Math.Clamp(filter.PageSize, 1, OfferFilterRequest.MaxPageSize);

        var query = _dbContext.Offers
            .AsNoTracking()
            .Where(o => o.EndDate > DateTime.UtcNow);

        if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
        {
            var pattern = $"%{EscapeLikePattern(filter.SearchTerm.Trim())}%";
            query = query.Where(o =>
                EF.Functions.ILike(o.Title, pattern, "\\") ||
                EF.Functions.ILike(o.Description, pattern, "\\") ||
                (o.Company != null && EF.Functions.ILike(o.Company, pattern, "\\")) ||
                (o.Location != null && EF.Functions.ILike(o.Location, pattern, "\\")));
        }

        if (filter.Category.HasValue)
            query = query.Where(o => o.Category == filter.Category.Value);

        if (filter.Experience.HasValue)
            query = query.Where(o => o.Experience == filter.Experience.Value);

        if (filter.WorkMode.HasValue)
            query = query.Where(o => o.WorkMode == filter.WorkMode.Value);

        if (!string.IsNullOrWhiteSpace(filter.Location))
        {
            var locationPattern = $"%{EscapeLikePattern(filter.Location.Trim())}%";
            query = query.Where(o => o.Location != null && EF.Functions.ILike(o.Location, locationPattern, "\\"));
        }

        if (!string.IsNullOrWhiteSpace(filter.Company))
        {
            var company = filter.Company.Trim();
            query = query.Where(o => o.Company == company);
        }

        if (filter.MinSalary.HasValue)
            query = query.Where(o => (o.SalaryMax ?? o.SalaryMin) >= filter.MinSalary.Value);

        if (filter.MaxSalary.HasValue)
            query = query.Where(o => (o.SalaryMin ?? o.SalaryMax) <= filter.MaxSalary.Value);

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(o => o.CreatedOn)
            .ThenBy(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OfferResponse
            {
                Id = o.Id,
                AuthorId = o.AuthorId,
                Title = o.Title,
                Description = o.Description,
                SalaryMin = o.SalaryMin,
                SalaryMax = o.SalaryMax,
                SalaryType = o.SalaryType,
                Category = o.Category,
                Stack = o.Stack,
                Experience = o.Experience,
                WorkMode = o.WorkMode,
                Location = o.Location,
                Requirements = o.Requirements,
                StartDate = o.StartDate,
                EndDate = o.EndDate,
                CreatedOn = o.CreatedOn,
                Company = o.Company
            })
            .ToListAsync();

        return new PagedResponse<OfferResponse>(items, page, pageSize, total);
    }

    public async Task<List<OfferResponse>> GetOffersByAuthorAsync(Guid authorId)
    {
        var offers = await _dbContext.Offers
            .AsNoTracking()
            .Where(o => o.AuthorId == authorId)
            .OrderByDescending(o => o.CreatedOn)
            .ToListAsync();

        return offers.Select(MapToOfferResponse).ToList();
    }

    public async Task<OfferResponse?> GetOfferByIdAsync(Guid id, bool includeDeleted = false)
    {
        var query = _dbContext.Offers.AsNoTracking();
        if (includeDeleted)
            query = query.IgnoreQueryFilters();

        var offer = await query.FirstOrDefaultAsync(o => o.Id == id);

        if (offer == null)
        {
            return null;
        }

        return MapToOfferResponse(offer);
    }

    public async Task<OfferResponse?> UpdateOfferAsync(Guid id, UpdateOfferRequest request, Guid userId)
    {
        var offer = await _dbContext.Offers.FirstOrDefaultAsync(o => o.Id == id);

        if (offer == null)
        {
            throw new KeyNotFoundException("Offer not found.");
        }

        if (offer.AuthorId != userId)
        {
            throw new UnauthorizedAccessException("You don't have permission to update this offer.");
        }

        var startDateChanged = request.StartDate.Date != offer.StartDate.Date;
        ValidateOfferData(request.Title, request.Description, request.Company, request.Location, request.Category, request.Experience, request.WorkMode, request.StartDate, request.EndDate, validateStartDate: startDateChanged);
        ValidateSalary(request.SalaryMin, request.SalaryMax, request.SalaryType);

        offer.Title = request.Title;
        offer.Description = request.Description;
        offer.SalaryMin = request.SalaryMin;
        offer.SalaryMax = request.SalaryMax;
        offer.SalaryType = request.SalaryType;
        offer.Category = request.Category;
        offer.Stack = request.Stack ?? new List<string>();
        offer.Requirements = MapRequirements(request.Requirements);
        offer.Experience = request.Experience;
        offer.WorkMode = request.WorkMode;
        offer.Location = NormalizeLocation(request.Location);
        offer.StartDate = request.StartDate;
        offer.EndDate = request.EndDate;
        offer.Company = request.Company;

        await _dbContext.SaveChangesAsync();

        return MapToOfferResponse(offer);
    }

    public async Task<bool> DeleteOfferAsync(Guid id, Guid userId)
    {
        var offer = await _dbContext.Offers.FirstOrDefaultAsync(o => o.Id == id);

        if (offer == null)
        {
            throw new KeyNotFoundException("Offer not found.");
        }

        if (offer.AuthorId != userId)
        {
            throw new UnauthorizedAccessException("You don't have permission to delete this offer.");
        }

        offer.DeletedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync();

        return true;
    }

    public async Task<int> DeleteAuthorOffersAsync(Guid authorId)
    {
        var offers = await _dbContext.Offers.Where(o => o.AuthorId == authorId).ToListAsync();
        var now = DateTime.UtcNow;

        foreach (var offer in offers)
            offer.DeletedAt = now;

        await _dbContext.SaveChangesAsync();
        return offers.Count;
    }

    private static void ValidateSalary(decimal? min, decimal? max, SalaryType type)
    {
        if (min < 0 || max < 0)
            throw new ArgumentException("Salary cannot be negative.");

        if (min > max)
            throw new ArgumentException("Minimum salary cannot be greater than maximum salary.");

        if (!Enum.IsDefined(type))
            throw new ArgumentException("Invalid salary type specified.");
    }

    private static void ValidateOfferData(string title, string description, string? company, string? location, object category, object experience, WorkMode workMode, DateTime startDate, DateTime endDate, bool validateStartDate)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title cannot be empty.");

        if (title.Length > OfferLimits.TitleMaxLength)
            throw new ArgumentException($"Title cannot be longer than {OfferLimits.TitleMaxLength} characters.");

        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Description cannot be empty.");

        if (description.Length > OfferLimits.DescriptionMaxLength)
            throw new ArgumentException($"Description cannot be longer than {OfferLimits.DescriptionMaxLength} characters.");

        if (company?.Length > OfferLimits.CompanyMaxLength)
            throw new ArgumentException($"Company cannot be longer than {OfferLimits.CompanyMaxLength} characters.");

        if (location?.Trim().Length > OfferLimits.LocationMaxLength)
            throw new ArgumentException($"Location cannot be longer than {OfferLimits.LocationMaxLength} characters.");

        if (!Enum.IsDefined(workMode))
            throw new ArgumentException("Invalid Work mode specified.");

        if (workMode != WorkMode.Remote && string.IsNullOrWhiteSpace(location))
            throw new ArgumentException("Location is required for local and hybrid offers.");

        if (!Enum.IsDefined(category.GetType(), category))
            throw new ArgumentException("Invalid Category specified.");

        if (!Enum.IsDefined(experience.GetType(), experience))
            throw new ArgumentException("Invalid Experience level specified.");

        if (validateStartDate && startDate.Date < DateTime.UtcNow.Date)
            throw new ArgumentException("Start date cannot be in the past.");

        if (endDate <= startDate)
            throw new ArgumentException("End date must be strictly after Start date.");
    }

    private static string? NormalizeLocation(string? location) =>
        string.IsNullOrWhiteSpace(location) ? null : location.Trim();

    private static string EscapeLikePattern(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");

    private static List<Requirement> MapRequirements(List<Requirement>? requirements)
    {
        if (requirements == null)
            return new List<Requirement>();

        foreach (var r in requirements)
        {
            if (string.IsNullOrWhiteSpace(r.Name))
                throw new ArgumentException("Requirement name cannot be empty.");
        }

        return requirements.Select(r => new Requirement
        {
            Id = Guid.NewGuid(),
            Name = r.Name.Trim(),
            Description = r.Description?.Trim() ?? string.Empty,
            Weight = r.Weight,
            IsRequired = r.IsRequired
        }).ToList();
    }

    private static OfferResponse MapToOfferResponse(JobOffer offer)
    {
        return new OfferResponse
        {
            Id = offer.Id,
            AuthorId = offer.AuthorId,
            Title = offer.Title,
            Description = offer.Description,
            SalaryMin = offer.SalaryMin,
            SalaryMax = offer.SalaryMax,
            SalaryType = offer.SalaryType,
            Category = offer.Category,
            Experience = offer.Experience,
            WorkMode = offer.WorkMode,
            Location = offer.Location,
            StartDate = offer.StartDate,
            EndDate = offer.EndDate,
            Company = offer.Company,
            CreatedOn = offer.CreatedOn,
            Stack = offer.Stack,
            Requirements = offer.Requirements,
            DeletedAt = offer.DeletedAt
        };
    }
}