using System.Net;
using System.Text.Json;
using Applicant.Models;
using Applicant.Services;

namespace AI.Tests;

public class LlmClientTests
{
    private readonly StubHttpHandler _http = new();

    [Fact]
    public async Task CompleteJson_ValidReply_ReturnsObject()
    {
        _http.Returns(TestData.LlmReply(new { full_name = "Jan Kowalski", skills = new[] { "C#" } }));

        var result = await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Equal("Jan Kowalski", result!.FullName);
        Assert.Equal(["C#"], result.Skills);
    }

    [Fact]
    public async Task CompleteJson_SendsMessagesAndSchema()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("my system prompt", "my input", LlmSchemas.Cv);

        using var body = JsonDocument.Parse(Assert.Single(_http.RequestBodies));
        var messages = body.RootElement.GetProperty("messages");
        Assert.Equal("system", messages[0].GetProperty("role").GetString());
        Assert.Equal("my system prompt", messages[0].GetProperty("content").GetString());
        Assert.Equal("my input", messages[1].GetProperty("content").GetString());

        var format = body.RootElement.GetProperty("response_format");
        Assert.Equal("json_schema", format.GetProperty("type").GetString());
        Assert.True(format.GetProperty("json_schema").GetProperty("strict").GetBoolean());
        Assert.Equal("object", format.GetProperty("json_schema").GetProperty("schema").GetProperty("type").GetString());
    }

    [Fact]
    public async Task CompleteJson_WithoutSchema_SendsNoResponseFormat()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.DoesNotContain("response_format", Assert.Single(_http.RequestBodies));
    }

    [Fact]
    public async Task CompleteJson_ReasoningOff_SendsReasoningEffortNone()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await TestData.LlmClient(_http, reasoning: "off").CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Contains("\"reasoning_effort\":\"none\"", Assert.Single(_http.RequestBodies));
    }

    [Fact]
    public async Task CompleteJson_ReasoningOn_KeepsModelDefault()
    {
        _http.Returns(TestData.LlmReply("{}"));

        await TestData.LlmClient(_http, reasoning: "on").CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.DoesNotContain("reasoning_effort", Assert.Single(_http.RequestBodies));
    }

    [Fact]
    public async Task CompleteJson_ReplyInCodeFence_IsUnwrapped()
    {
        _http.Returns(TestData.LlmReply("```json\n{\"full_name\": \"Jan\"}\n```"));

        var result = await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Equal("Jan", result!.FullName);
    }

    [Fact]
    public async Task CompleteJson_InvalidJson_ReturnsNull()
    {
        _http.Returns(TestData.LlmReply("to nie jest json"));

        var result = await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Null(result);
    }

    [Fact]
    public async Task CompleteJson_NoChoices_ReturnsNull()
    {
        _http.Returns(TestData.LlmRaw("{\"choices\": []}"));

        var result = await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Null(result);
    }

    [Fact]
    public async Task CompleteJson_ServerError_Throws()
    {
        _http.Returns(TestData.LlmRaw("boom", HttpStatusCode.InternalServerError));

        await Assert.ThrowsAsync<HttpRequestException>(() =>
            TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input"));
    }

    [Fact]
    public async Task CompleteJson_ModelRejectsReasoning_RetriesWithoutIt()
    {
        _http.Returns(TestData.LlmRaw("{\"error\": \"unknown param reasoning_effort\"}", HttpStatusCode.BadRequest))
             .Returns(TestData.LlmReply(new { full_name = "Jan" }));

        var result = await TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Equal("Jan", result!.FullName);
        Assert.Equal(2, _http.RequestBodies.Count);
        Assert.Contains("reasoning_effort", _http.RequestBodies[0]);
        Assert.DoesNotContain("reasoning_effort", _http.RequestBodies[1]);
    }

    [Fact]
    public async Task CompleteJson_OtherBadRequest_Throws()
    {
        _http.Returns(TestData.LlmRaw("{\"error\": \"context too long\"}", HttpStatusCode.BadRequest));

        await Assert.ThrowsAsync<HttpRequestException>(() =>
            TestData.LlmClient(_http).CompleteJsonAsync<ApplicantProfile>("system", "input"));

        Assert.Single(_http.RequestBodies);
    }

    [Fact]
    public async Task Native_SendsPromptAndInput()
    {
        _http.Returns(TestData.NativeReply("{}"));

        await TestData.LlmClient(_http, api: "native").CompleteJsonAsync<ApplicantProfile>("my system prompt", "my input", LlmSchemas.Cv);

        var body = Assert.Single(_http.RequestBodies);
        Assert.Contains("\"system_prompt\":\"my system prompt\"", body);
        Assert.Contains("\"input\":\"my input\"", body);
        Assert.Contains("\"reasoning\":\"off\"", body);
        Assert.DoesNotContain("response_format", body);
    }

    [Fact]
    public async Task Native_ValidReply_ReturnsObject()
    {
        _http.Returns(TestData.NativeReply("{\"full_name\": \"Jan\"}"));

        var result = await TestData.LlmClient(_http, api: "native").CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Equal("Jan", result!.FullName);
    }

    [Fact]
    public async Task Native_NoMessageInOutput_ReturnsNull()
    {
        _http.Returns(TestData.LlmRaw("{\"output\": [{\"type\": \"reasoning\", \"content\": \"...\"}]}"));

        var result = await TestData.LlmClient(_http, api: "native").CompleteJsonAsync<ApplicantProfile>("system", "input");

        Assert.Null(result);
    }

    [Fact]
    public void UnknownApi_Throws() =>
        Assert.Throws<InvalidOperationException>(() => TestData.LlmClient(_http, api: "gemini"));
}
