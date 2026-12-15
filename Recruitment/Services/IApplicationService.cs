using Recruitment.DTOs;

namespace Recruitment.Services;

public interface IApplicationService
{
    Task<ApplicationResponse?> CreateAsync(Guid applicantId, CreateApplicationRequest request);
    Task<CvAnalysisResponse?> AnalyseCvAsync(Guid offerId, IFormFile file, CancellationToken ct = default);
    Task<List<MyApplicationResponse>> GetMyApplicationsAsync(Guid applicantId);
    Task<bool> WithdrawAsync(Guid applicantId, Guid applicationId);

    Task<List<RecruiterApplicationResponse>> GetForOfferAsync(Guid recruiterId, Guid offerId);
    Task<RecruiterApplicationResponse?> GetByIdAsync(Guid recruiterId, Guid applicationId);
    Task<CandidateResponse?> GetCandidateAsync(Guid recruiterId, Guid applicationId, CancellationToken ct = default);
    Task<CvFileDto?> GetCvFileAsync(Guid recruiterId, Guid applicationId, CancellationToken ct = default);
    Task<bool> ChangeStatusAsync(Guid recruiterId, Guid applicationId, ChangeStatusRequest request);
    Task<bool> RequestAiEvaluationAsync(Guid recruiterId, Guid applicationId, string? comment);
    Task<EvaluationResponse?> AddEvaluationAsync(Guid recruiterId, Guid applicationId, CreateEvaluationRequest request);

    Task<List<Guid>> GetApplicantIdsAsync(Guid recruiterId);
    Task DeleteUserDataAsync(Guid userId);
}
