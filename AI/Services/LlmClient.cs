using System.Diagnostics;
using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Applicant.Services;

public sealed record LlmJsonSchema(string Name, JsonObject Schema);

public sealed class LlmReasoningSupport
{
    public bool Unsupported { get; set; }
}

public class LlmClient
{
    public const string OpenAiApi = "openai";
    public const string NativeApi = "native";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly HttpClient _client;
    private readonly LlmReasoningSupport _reasoningSupport;
    private readonly string _api;
    private readonly string _url;
    private readonly string _reasoning;
    private readonly double _temperature;
    private readonly int? _maxOutputTokens;
    private readonly ILogger<LlmClient> _logger;

    public LlmClient(HttpClient client, IConfiguration configuration, ILogger<LlmClient> logger,
        LlmReasoningSupport? reasoningSupport = null)
    {
        _client = client;
        _reasoningSupport = reasoningSupport ?? new LlmReasoningSupport();
        _logger = logger;
        _api = (configuration["Llm:Api"] ?? OpenAiApi).Trim().ToLowerInvariant();
        _url = configuration["Llm:Url"] ?? (_api == NativeApi
            ? "http://localhost:1234/api/v1/chat"
            : "http://localhost:1234/v1/chat/completions");
        Model = configuration["Llm:Model"] ?? "qwen3.5-9b";
        _reasoning = configuration["Llm:Reasoning"] ?? "off";
        _temperature = configuration.GetValue("Llm:Temperature", 0.0);
        _maxOutputTokens = configuration.GetValue<int?>("Llm:MaxOutputTokens");

        if (_api is not (OpenAiApi or NativeApi))
            throw new InvalidOperationException($"Llm:Api must be '{OpenAiApi}' or '{NativeApi}', not '{_api}'.");
    }

    public string Model { get; }

    public async Task<T?> CompleteJsonAsync<T>(string systemPrompt, string input, LlmJsonSchema? schema = null,
        CancellationToken ct = default)
        where T : class
    {
        var stopwatch = Stopwatch.StartNew();
        var raw = await CompleteAsync(systemPrompt, input, schema, ct);
        _logger.LogInformation("LLM {Model} answered in {ElapsedMs} ms", Model, stopwatch.ElapsedMilliseconds);

        if (string.IsNullOrWhiteSpace(raw))
        {
            _logger.LogWarning("LLM {Model} returned an empty response", Model);
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(CleanJsonOutput(raw), JsonOptions);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "LLM {Model} returned invalid JSON: {Output}", Model,
                raw.Length <= 500 ? raw : raw[..500]);
            return null;
        }
    }

    private async Task<string?> CompleteAsync(string systemPrompt, string input, LlmJsonSchema? schema, CancellationToken ct)
    {
        using var response = await SendWithReasoningFallbackAsync(systemPrompt, input, schema, ct);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            throw new HttpRequestException($"LLM returned {(int)response.StatusCode}: {body}", null, response.StatusCode);
        }

        using var doc = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);

        return _api == NativeApi ? ExtractNativeContent(doc) : ExtractOpenAiContent(doc);
    }

    private async Task<HttpResponseMessage> SendWithReasoningFallbackAsync(string systemPrompt, string input,
        LlmJsonSchema? schema, CancellationToken ct)
    {
        var sendReasoning = !string.IsNullOrWhiteSpace(_reasoning) && !_reasoningSupport.Unsupported;
        var response = await SendAsync(systemPrompt, input, schema, sendReasoning, ct);

        if (!sendReasoning || response.StatusCode != HttpStatusCode.BadRequest)
            return response;

        var body = await response.Content.ReadAsStringAsync(ct);
        if (!body.Contains("reasoning", StringComparison.OrdinalIgnoreCase))
            return response;

        _logger.LogWarning("LLM {Model} does not support reasoning; sending requests without it", Model);
        _reasoningSupport.Unsupported = true;
        response.Dispose();
        return await SendAsync(systemPrompt, input, schema, false, ct);
    }

    private Task<HttpResponseMessage> SendAsync(string systemPrompt, string input, LlmJsonSchema? schema,
        bool sendReasoning, CancellationToken ct)
    {
        var request = _api == NativeApi
            ? NativeRequest(systemPrompt, input, sendReasoning)
            : OpenAiRequest(systemPrompt, input, schema, sendReasoning);

        return _client.PostAsJsonAsync(_url, request, ct);
    }

    private Dictionary<string, object> OpenAiRequest(string systemPrompt, string input, LlmJsonSchema? schema, bool sendReasoning)
    {
        var request = new Dictionary<string, object>
        {
            ["model"] = Model,
            ["temperature"] = _temperature,
            ["messages"] = new object[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = input }
            }
        };

        if (schema is not null)
        {
            request["response_format"] = new
            {
                type = "json_schema",
                json_schema = new { name = schema.Name, strict = true, schema = schema.Schema }
            };
        }

        if (_maxOutputTokens is > 0)
            request["max_tokens"] = _maxOutputTokens.Value;

        if (sendReasoning && _reasoning != "on")
            request["reasoning_effort"] = _reasoning == "off" ? "none" : _reasoning;

        return request;
    }

    private Dictionary<string, object> NativeRequest(string systemPrompt, string input, bool sendReasoning)
    {
        var request = new Dictionary<string, object>
        {
            ["model"] = Model,
            ["system_prompt"] = systemPrompt,
            ["input"] = input,
            ["temperature"] = _temperature
        };

        if (_maxOutputTokens is > 0)
            request["max_output_tokens"] = _maxOutputTokens.Value;

        if (sendReasoning)
            request["reasoning"] = _reasoning;

        return request;
    }

    private static string CleanJsonOutput(string raw)
    {
        var trimmed = raw.Trim();
        if (trimmed.StartsWith("```"))
        {
            var firstLineEnd = trimmed.IndexOf('\n');
            if (firstLineEnd != -1)
                trimmed = trimmed[(firstLineEnd + 1)..];

            if (trimmed.EndsWith("```"))
                trimmed = trimmed[..^3];
        }
        return trimmed.Trim();
    }

    private static string? ExtractOpenAiContent(JsonDocument doc)
    {
        if (!doc.RootElement.TryGetProperty("choices", out var choices)
            || choices.ValueKind != JsonValueKind.Array
            || choices.GetArrayLength() == 0)
            return null;

        var choice = choices[0];
        return choice.TryGetProperty("message", out var message)
               && message.TryGetProperty("content", out var content)
               && content.ValueKind == JsonValueKind.String
            ? content.GetString()
            : null;
    }

    private static string? ExtractNativeContent(JsonDocument doc)
    {
        if (!doc.RootElement.TryGetProperty("output", out var output) || output.ValueKind != JsonValueKind.Array)
            return null;

        foreach (var item in output.EnumerateArray())
        {
            if (!item.TryGetProperty("type", out var type) || type.GetString() is not ("message" or "content"))
                continue;

            if (item.TryGetProperty("content", out var content) && content.ValueKind == JsonValueKind.String)
                return content.GetString();

            if (item.TryGetProperty("text", out var text) && text.ValueKind == JsonValueKind.String)
                return text.GetString();
        }

        return null;
    }
}
