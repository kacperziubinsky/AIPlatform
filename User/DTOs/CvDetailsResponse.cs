namespace User.DTOs;

public record CvDetailsResponse
{
    public Guid Id { get; init; }
    public string FileName { get; init; } = "";
    public DateTime UploadedAt { get; init; }
    public required string ParseStatus { get; init; }
    public string? ParseError { get; init; }
    public CvResponse? Data { get; init; }
}
