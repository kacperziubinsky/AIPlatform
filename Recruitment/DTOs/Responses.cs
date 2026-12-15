using System.Text.Json;
using Recruitment.Models;
using Recruitment.Models.Enums;

namespace Recruitment.DTOs;

public record ApplicationResponse(
    Guid Id,
    Guid OfferId,
    ApplicationStatus Status,
    DateTime CreatedAt);

public record MyApplicationResponse(
    Guid Id,
    Guid OfferId,
    string? OfferTitle,
    string? Company,
    ApplicationStatus Status,
    DateTime AppliedAt,
    DateTime UpdatedAt,
    List<ApplicantStatusChangeResponse> History,
    List<string> UnmetRequirements);

public record ApplicantStatusChangeResponse(
    ApplicationStatus? FromStatus,
    ApplicationStatus ToStatus,
    DateTime ChangedAt);

public record RecruiterApplicationResponse(
    Guid Id,
    Guid OfferId,
    Guid ApplicantId,
    Guid CvId,
    string? CoverLetter,
    ApplicationStatus Status,
    AiEvaluationStatus AiStatus,
    int? AiScore,
    string? AiError,
    List<EvaluationResponse> Evaluations,
    List<StatusChangeResponse> History,
    DateTime CreatedAt);

public record StatusChangeResponse(
    ApplicationStatus? FromStatus,
    ApplicationStatus ToStatus,
    Guid ChangedBy,
    StatusChangeActor ChangedByRole,
    string? Note,
    DateTime ChangedAt);

public record EvaluationResponse(
    Guid Id,
    int Score,
    string? Comment,
    EvaluationSource Source,
    List<RequirementAssessmentResponse> Breakdown,
    DateTime CreatedAt);

public record RequirementAssessmentResponse(
    Guid RequirementId,
    string Name,
    int Weight,
    bool IsRequired,
    MatchLevel Level,
    string? Evidence);

public record CvAnalysisResponse(
    int Score,
    List<string> Strengths,
    List<string> Weaknesses,
    List<string> Improvements);

public record CandidateResponse(
    Guid ApplicantId,
    UserProfileDto? Profile,
    CandidateCvResponse Cv);

public record CandidateCvResponse(
    Guid Id,
    string? FileName,
    DateTime? UploadedAt,
    string ParseStatus,
    string? ParseError,
    JsonElement? Data,
    bool IsDeleted,
    string DownloadUrl);
