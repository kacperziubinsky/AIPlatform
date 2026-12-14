using Microsoft.EntityFrameworkCore;
using Offer.Data;
using Offer.DTOs;
using Offer.Extensions;
using Offer.Models.Enums;

namespace Offer.Services;

public class OfferInfoServices : IOfferInfoService
{
    private readonly OfferDbContext _dbContext;

    public OfferInfoServices(OfferDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    private IQueryable<JobOffer> ActiveOffers()
    {
        var now = DateTime.UtcNow;
        return _dbContext.Offers.AsNoTracking().Where(o => o.EndDate > now);
    }

    public async Task<Dictionary<string, int>> GetOfferCategories()
    {
        var categoryCounts = await ActiveOffers()
            .GroupBy(o => o.Category)
            .Select(g => new { Category = g.Key, Count = g.Count() })
            .ToListAsync();

        return categoryCounts.ToDictionary(o => o.Category.GetDisplayName(), o => o.Count);
    }

    public async Task<List<string>> GetCompanies()
    {
        return await ActiveOffers()
            .Where(o => o.Company != null && o.Company != "")
            .Select(o => o.Company!)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();
    }

    public async Task<Dictionary<string, decimal>> GetAvgSalary()
    {
        var categories = await ActiveOffers()
            .Where(o => o.SalaryMin > 0 || o.SalaryMax > 0)
            .GroupBy(o => o.Category)
            .Select(g => new
            {
                Category = g.Key,
                AvgSalary = g.Average(o => ((o.SalaryMin ?? o.SalaryMax)!.Value + (o.SalaryMax ?? o.SalaryMin)!.Value) / 2)
            })
            .ToListAsync();

        return categories.ToDictionary(o => o.Category.GetDisplayName(), o => Math.Round(o.AvgSalary, 2));
    }

    public List<EnumOptionDto> GetCategories() => EnumExtensions.ToOptionList<Category>();

    public List<EnumOptionDto> GetExperiences() => EnumExtensions.ToOptionList<Experience>();

    public List<EnumOptionDto> GetWorkMode() => EnumExtensions.ToOptionList<WorkMode>();
}
