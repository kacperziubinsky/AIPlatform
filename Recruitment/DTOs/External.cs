using System.Text.Json;
using Recruitment.Models.Enums;

namespace Recruitment.DTOs;

public record OfferDto
{
    public Guid Id { get; init; }
    public Guid AuthorId { get; init; }
    public string Title { get; init; } = "";
    public string Description { get; init; } = "";
    public string? Company { get; init; }
    public OfferExperience Experience { get; init; }
    public List<string> Stack { get; init; } = new();
    public List<OfferRequirementDto> Requirements { get; init; } = new();
    public DateTime EndDate { get; init; }
    public DateTime? DeletedAt { get; init; }
}

public record OfferRequirementDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? Description { get; init; }
    public int Weight { get; init; }
    public bool IsRequired { get; init; }
}

public record CvDto
{
    public Guid Id { get; init; }
    public string? FileName { get; init; }
    public DateTime? UploadedAt { get; init; }
    public string ParseStatus { get; init; } = "";
    public string? ParseError { get; init; }

    public JsonElement? Data { get; init; }
}

public record AiEvaluationRequest(AiOfferDto Offer, AiCandidateDto Candidate, string? Comment = null);

public record AiCandidateDto(JsonElement Skills, JsonElement WorkHistory, JsonElement Education, JsonElement Languages)
{
    private static readonly JsonElement EmptyArray = JsonDocument.Parse("[]").RootElement.Clone();

    public static AiCandidateDto FromParsedCv(JsonElement cv) => new(
        Get(cv, "skills"), Get(cv, "workHistory"), Get(cv, "education"), Get(cv, "languages"));

    private static JsonElement Get(JsonElement cv, string name)
    {
        if (cv.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in cv.EnumerateObject())
            {
                if (string.Equals(property.Name, name, StringComparison.OrdinalIgnoreCase)
                    && property.Value.ValueKind == JsonValueKind.Array)
                    return property.Value.Clone();
            }
        }

        return EmptyArray;
    }
}

public record UserProfileDto
{
    public Guid Id { get; init; }
    public string? Firstname { get; init; }
    public string? Lastname { get; init; }
    public string? Phone { get; init; }
    public string? City { get; init; }
    public List<string> Stack { get; init; } = new();
    public int Experience { get; init; }
}

public sealed record CvFileDto(byte[] Content, string FileName, string ContentType);

public record AiOfferDto(string Title, string Description, string Experience, List<AiRequirementDto> Requirements);

public record AiRequirementDto(Guid Id, string Name, string? Description);

public record AiEvaluationResult
{
    public List<AiAssessmentDto> Assessments { get; init; } = new();
    public string? Summary { get; init; }
}

public record AiAssessmentDto(Guid RequirementId, string Level, string? Evidence);
