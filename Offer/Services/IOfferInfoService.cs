using Offer.DTOs;

namespace Offer.Services;

public interface IOfferInfoService
{
    public Task<Dictionary<string, int>> GetOfferCategories();
    public Task<Dictionary<string, decimal>> GetAvgSalary();
    public Task<List<String>> GetCompanies();
    public List<EnumOptionDto> GetExperiences();
    public List<EnumOptionDto> GetWorkMode();
    public List<EnumOptionDto> GetCategories();
    
}