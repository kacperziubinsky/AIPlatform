using System.Net;
using System.Net.Http.Json;
using Recruitment.Services;

namespace Recruitment.Tests;

public class AiServiceClientTests
{
    private sealed class Handler(HttpStatusCode status, object body) : HttpMessageHandler
    {
        public string? Url { get; private set; }
        public string Body { get; private set; } = "";

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Url = request.RequestUri!.AbsolutePath;
            Body = await request.Content!.ReadAsStringAsync(ct);
            return new HttpResponseMessage(status) { Content = JsonContent.Create(body) };
        }
    }

    private static AiServiceClient CreateClient(Handler handler) =>
        new(new HttpClient(handler) { BaseAddress = new Uri("http://ai.test/") });

    [Fact]
    public async Task AnalyseCv_Valid_SendsFileAndOfferAndReadsResult()
    {
        var handler = new Handler(HttpStatusCode.OK,
            new { score = 70, strengths = new[] { "C#" }, weaknesses = new[] { "SQL" }, improvements = new[] { "Opisz projekty" } });

        var result = await CreateClient(handler).AnalyseCvAsync(
            TestData.Offer(requirements: [TestData.Requirement("Docker")]), TestData.CvFile());

        Assert.Equal("/api/offeranalise", handler.Url);
        Assert.Contains("cv.pdf", handler.Body);
        Assert.Contains("Docker", handler.Body);
        Assert.Equal(70, result.Score);
        Assert.Equal("C#", Assert.Single(result.Strengths));
        Assert.Equal("SQL", Assert.Single(result.Weaknesses));
        Assert.Equal("Opisz projekty", Assert.Single(result.Improvements));
    }

    [Fact]
    public async Task AnalyseCv_BadFile_ThrowsArgumentExceptionWithDetail()
    {
        var client = CreateClient(new Handler(HttpStatusCode.BadRequest, new { detail = "Bad file." }));

        var ex = await Assert.ThrowsAsync<ArgumentException>(() => client.AnalyseCvAsync(TestData.Offer(), TestData.CvFile()));
        Assert.Equal("Bad file.", ex.Message);
    }

    [Fact]
    public async Task AnalyseCv_AiFails_ThrowsHttpRequestException()
    {
        var client = CreateClient(new Handler(HttpStatusCode.BadGateway, new { detail = "x" }));

        await Assert.ThrowsAsync<HttpRequestException>(() => client.AnalyseCvAsync(TestData.Offer(), TestData.CvFile()));
    }
}
