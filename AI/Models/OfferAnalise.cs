using System.Text.Json.Serialization;

namespace Applicant.Models;

public class OfferAnalise
{
    [JsonRequired]
    [JsonPropertyName("score")]
    public int Score { get; set; }

    [JsonPropertyName("strengths")]
    public List<string> Strengths { get; set; } = [];

    [JsonPropertyName("weaknesses")]
    public List<string> Weaknesses { get; set; } = [];

    [JsonPropertyName("improvements")]
    public List<string> Improvements { get; set; } = [];
}
