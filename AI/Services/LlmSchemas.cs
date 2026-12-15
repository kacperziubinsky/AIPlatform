using System.Text.Json.Nodes;

namespace Applicant.Services;

public static class LlmSchemas
{
    public static readonly string[] Levels = ["none", "weak", "partial", "full"];

    public static LlmJsonSchema Cv { get; } = new("cv_profile", Object(new()
    {
        ["full_name"] = NullableString(),
        ["email"] = NullableString(),
        ["phone"] = NullableString(),
        ["location"] = NullableString(),
        ["skills"] = Array(new JsonObject { ["type"] = "string" }, maxItems: 30),
        ["work_history"] = Array(Object(new()
        {
            ["title"] = NullableString(),
            ["company"] = NullableString(),
            ["start"] = NullableString(),
            ["end"] = NullableString()
        })),
        ["education"] = Array(Object(new()
        {
            ["degree"] = NullableString(),
            ["school"] = NullableString(),
            ["field"] = NullableString()
        })),
        ["languages"] = Array(Object(new()
        {
            ["name"] = new JsonObject { ["type"] = "string" },
            ["level"] = NullableString()
        }))
    }));

    public static LlmJsonSchema Evaluation { get; } = new("requirement_assessment", Object(new()
    {
        ["requirements"] = Array(Object(new()
        {
            ["id"] = new JsonObject { ["type"] = "string" },
            ["level"] = new JsonObject { ["type"] = "string", ["enum"] = new JsonArray(Levels.Select(l => (JsonNode)l).ToArray()) },
            ["evidence"] = NullableString()
        }), minItems: 1),
        ["summary"] = new JsonObject { ["type"] = "string" }
    }));

    public static LlmJsonSchema OfferAnalise { get; } = new("offer_analysis", Object(new()
    {
        ["score"] = new JsonObject { ["type"] = "integer", ["minimum"] = 0, ["maximum"] = 100 },
        ["strengths"] = Array(new JsonObject { ["type"] = "string" }, maxItems: 5),
        ["weaknesses"] = Array(new JsonObject { ["type"] = "string" }, maxItems: 5),
        ["improvements"] = Array(new JsonObject { ["type"] = "string" }, maxItems: 5)
    }));

    private static JsonObject NullableString() => new() { ["type"] = new JsonArray("string", "null") };

    private static JsonObject Array(JsonObject items, int? minItems = null, int? maxItems = null)
    {
        var array = new JsonObject { ["type"] = "array", ["items"] = items };
        if (minItems is not null) array["minItems"] = minItems;
        if (maxItems is not null) array["maxItems"] = maxItems;
        return array;
    }

    private static JsonObject Object(Dictionary<string, JsonObject> properties)
    {
        var props = new JsonObject();
        foreach (var (name, schema) in properties)
            props[name] = schema;

        return new JsonObject
        {
            ["type"] = "object",
            ["properties"] = props,
            ["required"] = new JsonArray(properties.Keys.Select(k => (JsonNode)k).ToArray()),
            ["additionalProperties"] = false
        };
    }
}
