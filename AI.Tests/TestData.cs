using System.Net;
using System.Text.Json;
using Applicant.Models;
using Applicant.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;

namespace AI.Tests;

public static class TestData
{
    public static IConfiguration Config(string reasoning = "off", string api = "openai", int? maxCvText = null) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Llm:Api"] = api,
                ["Llm:Url"] = api == "native" ? "http://llm.test/api/v1/chat" : "http://llm.test/v1/chat/completions",
                ["Llm:Model"] = $"model-{Guid.NewGuid()}",
                ["Llm:Reasoning"] = reasoning,
                ["Cv:MaxTextLength"] = maxCvText?.ToString()
            })
            .Build();

    public static LlmClient LlmClient(StubHttpHandler handler, string reasoning = "off", string api = "openai") =>
        new(new HttpClient(handler), Config(reasoning, api), NullLogger<LlmClient>.Instance);

    public static CvParser CvParser(StubHttpHandler handler, int? maxCvText = null) =>
        new(new LlmClient(new HttpClient(handler), Config(maxCvText: maxCvText), NullLogger<LlmClient>.Instance),
            Config(maxCvText: maxCvText), NullLogger<CvParser>.Instance);

    public static CandidateEvaluator Evaluator(StubHttpHandler handler) => new(LlmClient(handler));

    public static HttpResponseMessage LlmReply(string content) =>
        LlmRaw(JsonSerializer.Serialize(new { choices = new[] { new { message = new { role = "assistant", content } } } }));

    public static HttpResponseMessage NativeReply(string content) =>
        LlmRaw(JsonSerializer.Serialize(new { output = new[] { new { type = "message", content } } }));

    public static HttpResponseMessage LlmReply(object json) =>
        LlmReply(JsonSerializer.Serialize(json));

    public static HttpResponseMessage LlmRaw(string body, HttpStatusCode status = HttpStatusCode.OK) =>
        new(status) { Content = new StringContent(body) };

    public static EvaluationRequest EvaluationRequest(params string[] requirements) => new()
    {
        Offer = new EvaluationOffer
        {
            Title = "Backend dev",
            Description = "Opis",
            Experience = "Junior",
            Requirements = requirements
                .Select(name => new EvaluationRequirement { Id = Guid.NewGuid(), Name = name })
                .ToList()
        },
        Candidate = new EvaluationCandidate { Skills = ["C#"] }
    };

    public static object Assessment(string id, string level, string? evidence = "Pracował 2 lata w C#") =>
        new { id, level, evidence };

    public static byte[] Pdf(string? text = "Jan Kowalski, C# developer")
    {
        var builder = new PdfDocumentBuilder();
        var page = builder.AddPage(PageSize.A4);

        if (text != null)
            page.AddText(text, 12, new PdfPoint(25, 700), builder.AddStandard14Font(Standard14Font.Helvetica));

        return builder.Build();
    }

    public static byte[] Docx(params string[] paragraphs)
    {
        const string ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
        var body = string.Concat(paragraphs.Select(p =>
            $"<w:p><w:r><w:t xml:space=\"preserve\">{System.Security.SecurityElement.Escape(p)}</w:t></w:r></w:p>"));

        using var ms = new MemoryStream();
        using (var zip = new System.IO.Compression.ZipArchive(ms, System.IO.Compression.ZipArchiveMode.Create, leaveOpen: true))
        {
            var entry = zip.CreateEntry("word/document.xml");
            using var writer = new StreamWriter(entry.Open());
            writer.Write($"<?xml version=\"1.0\" encoding=\"UTF-8\"?><w:document xmlns:w=\"{ns}\"><w:body>{body}</w:body></w:document>");
        }

        return ms.ToArray();
    }

    public static IFormFile File(byte[] content, string fileName = "cv.pdf") =>
        new FormFile(new MemoryStream(content), 0, content.Length, "file", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = "application/pdf"
        };
}
