namespace User.DTOs;

public sealed record CvFile(Stream Content, string FileName, string ContentType);
