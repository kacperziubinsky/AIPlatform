using System.Net;
using Recruitment.DTOs;

namespace Recruitment.Services;

public class UserServiceClient(HttpClient client) : IUserServiceClient
{
    public async Task<CvDto?> GetCvAsync(Guid userId, Guid cvId, bool includeDeleted = false, CancellationToken ct = default)
    {
        var url = $"internal/users/{userId}/cvs/{cvId}";
        if (includeDeleted)
            url += "?includeDeleted=true";

        using var response = await client.GetAsync(url, ct);

        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<CvDto>(ct);
    }

    public async Task<UserProfileDto?> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        using var response = await client.GetAsync($"internal/users/{userId}", ct);

        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<UserProfileDto>(ct);
    }

    public async Task<CvFileDto?> GetCvFileAsync(Guid userId, Guid cvId, CancellationToken ct = default)
    {
        using var response = await client.GetAsync($"internal/users/{userId}/cvs/{cvId}/file", ct);

        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;

        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsByteArrayAsync(ct);
        var fileName = response.Content.Headers.ContentDisposition?.FileNameStar
                       ?? response.Content.Headers.ContentDisposition?.FileName?.Trim('"')
                       ?? "cv";
        var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";

        return new CvFileDto(content, fileName, contentType);
    }
}
