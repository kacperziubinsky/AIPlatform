using Applicant.Controllers;
using Applicant.Models;
using Applicant.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;

namespace AI.Tests;

public class OfferAnaliseControllerTests
{
    private readonly StubHttpHandler _http = new();

    private Task<ActionResult<OfferAnalise>> PostAsync(byte[] file, string fileName = "cv.pdf") =>
        new OfferAnaliseController(new OfferAnalyser(TestData.LlmClient(_http), TestData.Config()),
                NullLogger<OfferAnaliseController>.Instance)
            .Post(TestData.File(file, fileName), "Backend dev, Docker");

    [Fact]
    public async Task Post_Valid_ReturnsAnalysisAndSendsCvAndOffer()
    {
        _http.Returns(TestData.LlmReply(new
        {
            score = 120, strengths = new[] { "C#" }, weaknesses = new[] { "Docker" }, improvements = new[] { "Opisz projekty" }
        }));

        var result = await PostAsync(TestData.Pdf());

        var analysis = Assert.IsType<OfferAnalise>(Assert.IsType<OkObjectResult>(result.Result).Value);
        Assert.Equal(100, analysis.Score);
        Assert.Equal("Docker", Assert.Single(analysis.Weaknesses));
        var body = Assert.Single(_http.RequestBodies);
        Assert.Contains("Jan Kowalski", body);
        Assert.Contains("Backend dev, Docker", body);
    }

    [Fact]
    public async Task Post_UnsupportedFile_Returns400() =>
        Assert.Equal(400, Assert.IsType<ObjectResult>((await PostAsync([1], "cv.txt")).Result).StatusCode);

    [Fact]
    public async Task Post_NoText_Returns422() =>
        Assert.Equal(422, Assert.IsType<ObjectResult>((await PostAsync(TestData.Pdf(null))).Result).StatusCode);

    [Fact]
    public async Task Post_ReplyWithoutScore_Returns502()
    {
        _http.Returns(TestData.LlmReply(new { strengths = new[] { "C#" } }));

        Assert.Equal(502, Assert.IsType<ObjectResult>((await PostAsync(TestData.Pdf())).Result).StatusCode);
    }
}
