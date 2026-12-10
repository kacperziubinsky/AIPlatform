using Microsoft.AspNetCore.Mvc;
using Offer.DTOs;
using Offer.Services;

namespace Offer.Controllers;

[ApiController]
[Route("offers/information")]
public class OfferInformationController : ControllerBase
{
    private readonly IOfferInfoService _offerInfoService;

    public OfferInformationController(IOfferInfoService offerInfoService)
    {
        _offerInfoService = offerInfoService;
    }
    
    [HttpGet("companies")]
    public async Task<ActionResult<List<String>>> GetCompanies()
    {
        var companies =  await _offerInfoService.GetCompanies();
        return Ok(companies);
    }

    [HttpGet("categories")]
    [ResponseCache(Duration = 3600)]
    public ActionResult<List<EnumOptionDto>> GetCategories()
    {
        var categories = _offerInfoService.GetCategories();
        return Ok(categories);
    }

    [HttpGet("workmodes")]
    [ResponseCache(Duration = 3600)]
    public ActionResult<List<EnumOptionDto>> GetWorkMode()
    {
        var workModes = _offerInfoService.GetWorkMode();
        return Ok(workModes);
    }

    [HttpGet("experiences")]
    [ResponseCache(Duration = 3600)]
    public ActionResult<List<EnumOptionDto>> GetExperiences()
    {
        var experiences = _offerInfoService.GetExperiences();
        return Ok(experiences);
    }

    [HttpGet("salaries")]
    public async Task<ActionResult<Dictionary<String, decimal>>> GetSalaries()
    {
        var avgSalary = await _offerInfoService.GetAvgSalary();
        return Ok(avgSalary);
    }

    [HttpGet("offers-count")]
    public async Task<ActionResult<Dictionary<String, int>>> GetOffers()
    {
        var offers = await _offerInfoService.GetOfferCategories();
        return Ok(offers);
    }
}