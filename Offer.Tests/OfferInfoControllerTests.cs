using Microsoft.AspNetCore.Mvc;
using Moq;
using Offer.Controllers;
using Offer.DTOs;
using Offer.Services;

namespace Offer.Tests;

public class OfferInfoControllerTests
{
    private readonly Mock<IOfferInfoService> _service = new();

    private OfferInformationController CreateController() => new(_service.Object);

    [Fact]
    public async Task GetOfferCategories_ReturnsOkWithCategoryCounts()
    {
        var expected = new Dictionary<string, int>
        {
            ["Backend"] = 12,
            ["Frontend"] = 8
        };
        _service.Setup(s => s.GetOfferCategories()).ReturnsAsync(expected);

        var result = await CreateController().GetOffers();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(expected, okResult.Value);
        _service.Verify(s => s.GetOfferCategories(), Times.Once);
    }

    [Fact]
    public async Task GetCompanies_ReturnsOkWithCompanyList()
    {
        var expected = new List<string> { "Acme Corp", "Globex" };
        _service.Setup(s => s.GetCompanies()).ReturnsAsync(expected);

        var result = await CreateController().GetCompanies();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(expected, okResult.Value);
        _service.Verify(s => s.GetCompanies(), Times.Once);
    }

    [Fact]
    public async Task GetAVGSalary_ReturnsOkWithAverageSalaries()
    {
        var expected = new Dictionary<string, decimal>
        {
            ["Backend"] = 18500.50m,
            ["AI"] = 24000.00m
        };
        _service.Setup(s => s.GetAvgSalary()).ReturnsAsync(expected);

        var result = await CreateController().GetSalaries();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(expected, okResult.Value);
        _service.Verify(s => s.GetAvgSalary(), Times.Once);
    }

    [Fact]
    public void GetCategories_ReturnsOkWithEnumOptions()
    {
        var expected = new List<EnumOptionDto>
        {
            new(0, "Ai", "AI"),
            new(1, "Backend", "Backend")
        };
        _service.Setup(s => s.GetCategories()).Returns(expected);

        var result = CreateController().GetCategories();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(expected, okResult.Value);
        _service.Verify(s => s.GetCategories(), Times.Once);
    }

    [Fact]
    public void GetExperiences_ReturnsOkWithEnumOptions()
    {
        var expected = new List<EnumOptionDto>
        {
            new(0, "Junior", "Junior"),
            new(1, "Mid", "Mid")
        };
        _service.Setup(s => s.GetExperiences()).Returns(expected);

        var result = CreateController().GetExperiences();

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(expected, okResult.Value);
        _service.Verify(s => s.GetExperiences(), Times.Once);
    }
}