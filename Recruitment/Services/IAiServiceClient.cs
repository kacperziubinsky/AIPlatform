using Recruitment.DTOs;

namespace Recruitment.Services;

public interface IAiServiceClient
{
    Task<AiEvaluationResult> EvaluateAsync(AiEvaluationRequest request, CancellationToken ct = default);
    Task<CvAnalysisResponse> AnalyseCvAsync(OfferDto offer, IFormFile file, CancellationToken ct = default);
}
