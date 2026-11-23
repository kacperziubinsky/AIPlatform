using Applicant.Services;

namespace AI.Tests;

public class CvParserTests
{
    private readonly StubHttpHandler _http = new();

    [Fact]
    public async Task Parse_LongText_IsCutToTheLimit()
    {
        _http.Returns(TestData.LlmReply("{}"));
        var lines = Enumerable.Range(1, 200).Select(i => $"Linia numer {i:000} z doświadczeniem zawodowym.");
        var text = string.Join('\n', lines);

        await TestData.CvParser(_http, maxCvText: 1000).ParseAsync(text);

        var body = Assert.Single(_http.RequestBodies);
        Assert.Contains("Linia numer 001", body);
        Assert.DoesNotContain("Linia numer 200", body);
    }

    [Fact]
    public void Truncate_ShortText_IsUnchanged()
    {
        var result = CvParser.Truncate("krótkie CV", 100, out var truncated);

        Assert.Equal("krótkie CV", result);
        Assert.False(truncated);
    }

    [Fact]
    public void Truncate_CutsAtLastLineBreak()
    {
        var result = CvParser.Truncate("aaaa\nbbbb\ncccc", 12, out var truncated);

        Assert.True(truncated);
        Assert.Equal("aaaa\nbbbb", result);
    }

    [Fact]
    public async Task Parse_UnparsableReply_ThrowsLlmOutputException()
    {
        _http.Returns(TestData.LlmReply("nie json"));

        await Assert.ThrowsAsync<LlmOutputException>(() => TestData.CvParser(_http).ParseAsync("CV"));
    }

    [Fact]
    public void Prompt_UsesCorrectDegreeNames()
    {
        var prompt = CvParser.BuildPrompt();

        Assert.Contains("Bachelor", prompt);
        Assert.DoesNotContain("Beachler", prompt);
    }
}

public class CvTextExtractorTests
{
    [Fact]
    public void Docx_ParagraphsBecomeLines()
    {
        var text = CvTextExtractor.Extract(new MemoryStream(TestData.Docx("Jan Kowalski", "C# Developer")), "cv.docx");

        var lines = text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        Assert.Equal(["Jan Kowalski", "C# Developer"], lines);
    }

    [Fact]
    public void Docx_PolishCharactersAndXmlEntitiesSurvive()
    {
        var text = CvTextExtractor.Extract(new MemoryStream(TestData.Docx("Zażółć gęślą jaźń & <test>")), "cv.docx");

        Assert.Contains("Zażółć gęślą jaźń & <test>", text);
    }

    [Fact]
    public void Docx_NotAZip_ThrowsFormatException() =>
        Assert.Throws<CvFormatException>(() =>
            CvTextExtractor.Extract(new MemoryStream("not a zip"u8.ToArray()), "cv.docx"));

    [Fact]
    public void Pdf_ExtractsText()
    {
        var text = CvTextExtractor.Extract(new MemoryStream(TestData.Pdf("Jan Kowalski")), "cv.pdf");

        Assert.Contains("Jan Kowalski", text);
    }

    [Fact]
    public void OtherExtension_ThrowsFormatException() =>
        Assert.Throws<CvFormatException>(() => CvTextExtractor.Extract(new MemoryStream([1, 2, 3]), "cv.txt"));
}
