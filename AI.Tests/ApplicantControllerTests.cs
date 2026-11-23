using Applicant.Controllers;
using Applicant.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;

namespace AI.Tests;

public class ApplicantControllerTests
{
    private readonly StubHttpHandler _http = new();

    private ApplicantController CreateApplicantController() =>
        new(TestData.CvParser(_http), NullLogger<ApplicantController>.Instance);


    [Fact]
    public async Task Post_ValidPdf_Returns200WithProfile()
    {
        _http.Returns(TestData.LlmReply(new { full_name = "Jan Kowalski", skills = new[] { "C#" } }));

        var result = await CreateApplicantController().Post(TestData.File(TestData.Pdf("Jan Kowalski, C# developer")));

        var profile = Assert.IsType<ApplicantProfile>(Assert.IsType<OkObjectResult>(result.Result).Value);
        Assert.Equal("Jan Kowalski", profile.FullName);
    }

    [Fact]
    public async Task Post_ValidPdf_SendsExtractedTextToLlm()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await CreateApplicantController().Post(TestData.File(TestData.Pdf("Jan Kowalski, C# developer")));

        Assert.Contains("Jan Kowalski", Assert.Single(_http.RequestBodies));
    }

    [Fact]
    public async Task Post_NoFile_Returns400() =>
        await AssertBadRequest(null);

    [Fact]
    public async Task Post_EmptyFile_Returns400() =>
        await AssertBadRequest(TestData.File([]));

    [Fact]
    public async Task Post_UnsupportedExtension_Returns400() =>
        await AssertBadRequest(TestData.File(TestData.Pdf(), "cv.txt"));

    [Fact]
    public async Task Post_PdfContentNamedDocx_Returns400() =>
        await AssertBadRequest(TestData.File(TestData.Pdf(), "cv.docx"));

    [Fact]
    public async Task Post_ValidDocx_SendsExtractedTextToLlm()
    {
        _http.Returns(TestData.LlmReply(new { full_name = "Anna Nowak" }));

        var result = await CreateApplicantController()
            .Post(TestData.File(TestData.Docx("Anna Nowak", "Senior .NET Developer"), "cv.docx"));

        Assert.Equal("Anna Nowak", Assert.IsType<ApplicantProfile>(Assert.IsType<OkObjectResult>(result.Result).Value).FullName);
        var body = Assert.Single(_http.RequestBodies);
        Assert.Contains("Anna Nowak", body);
        Assert.Contains("Senior .NET Developer", body);
    }

    [Fact]
    public async Task Post_SendsCvJsonSchema()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await CreateApplicantController().Post(TestData.File(TestData.Pdf()));

        var body = Assert.Single(_http.RequestBodies);
        Assert.Contains("\"json_schema\"", body);
        Assert.Contains("\"cv_profile\"", body);
        Assert.Contains("\"work_history\"", body);
    }

    [Fact]
    public async Task Post_CorruptPdf_Returns400() =>
        await AssertBadRequest(TestData.File("not a pdf at all"u8.ToArray()));

    private async Task AssertBadRequest(Microsoft.AspNetCore.Http.IFormFile? file)
    {
        var result = await CreateApplicantController().Post(file);

        Assert.Equal(400, Assert.IsType<ObjectResult>(result.Result).StatusCode);
        Assert.Empty(_http.RequestBodies);
    }

    [Fact]
    public async Task Post_PdfWithoutText_Returns422()
    {
        var result = await CreateApplicantController().Post(TestData.File(TestData.Pdf(text: null)));

        Assert.Equal(422, Assert.IsType<ObjectResult>(result.Result).StatusCode);
        Assert.Empty(_http.RequestBodies);
    }

    [Fact]
    public async Task Post_UnparsableLlmReply_Returns502()
    {
        _http.Returns(TestData.LlmReply("nie json"));

        var result = await CreateApplicantController().Post(TestData.File(TestData.Pdf()));

        var obj = Assert.IsType<ObjectResult>(result.Result);
        Assert.Equal(502, obj.StatusCode);
    }
}
