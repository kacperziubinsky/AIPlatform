using System.Net;

namespace Auth.Services;

public class UserServiceClient(HttpClient client) : IUserServiceClient
{
    public async Task CreateUserAsync(Guid userId, CancellationToken ct = default)
    {
        using var response = await client.PostAsync($"internal/users/{userId}", null, ct);
        response.EnsureSuccessStatusCode();
    }

    public async Task DeleteUserAsync(Guid userId, CancellationToken ct = default)
    {
        using var response = await client.DeleteAsync($"internal/users/{userId}", ct);
        if (response.StatusCode != HttpStatusCode.NotFound)
            response.EnsureSuccessStatusCode();
    }
}
