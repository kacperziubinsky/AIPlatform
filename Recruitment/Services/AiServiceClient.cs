using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Recruitment.DTOs;

namespace Recruitment.Services;

public class AiServiceClient(HttpClient client) : IAiServiceClient
{
    private static readonly JsonSerializerOptions OfferJsonOptions = new(JsonSerializerDefaults.Web)
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public async Task<AiEvaluationResult> EvaluateAsync(AiEvaluationRequest request, CancellationToken ct = default)
    {
        using var response = await client.PostAsJsonAsync("api/evaluations", request, ct);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            throw new HttpRequestException($"AI service returned {(int)response.StatusCode}: {body}", null, response.StatusCode);
        }

        return await response.Content.ReadFromJsonAsync<AiEvaluationResult>(ct)
               ?? throw new InvalidOperationException("AI service returned an empty result.");
    }

    public async Task<CvAnalysisResponse> AnalyseCvAsync(OfferDto offer, IFormFile file, CancellationToken ct = default)
    {
        var offerJson = JsonSerializer.Serialize(new
        {
            offer.Title,
            offer.Description,
            Experience = offer.Experience.ToString(),
            offer.Stack,
            Requirements = offer.Requirements.Select(r => new { r.Name, r.Description, r.Weight, r.IsRequired })
        }, OfferJsonOptions);

        using var form = new MultipartFormDataContent();
        form.Add(new StreamContent(file.OpenReadStream()), "file", file.FileName);
        form.Add(new StringContent(offerJson), "offer");

        using var response = await client.PostAsync("api/offeranalise", form, ct);

        if ((int)response.StatusCode is 400 or 422)
        {
            var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(ct);
            throw new ArgumentException(problem?.Detail ?? "The CV could not be read.");
        }

        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"AI service returned {(int)response.StatusCode}.", null, response.StatusCode);

        return await response.Content.ReadFromJsonAsync<CvAnalysisResponse>(ct)
               ?? throw new HttpRequestException("AI service returned an empty result.");
    }
}
