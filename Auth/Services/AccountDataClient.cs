namespace Auth.Services;

public interface IAccountDataClient
{
    Task DeleteUserDataAsync(Guid userId, CancellationToken ct = default);
}

public class AccountDataClient(IHttpClientFactory factory) : IAccountDataClient
{
    public const string Recruitment = "Recruitment";
    public const string Offer = "Offer";

    public async Task DeleteUserDataAsync(Guid userId, CancellationToken ct = default)
    {
        await DeleteAsync(Recruitment, $"internal/users/{userId}", ct);
        await DeleteAsync(Offer, $"internal/authors/{userId}/offers", ct);
    }

    private async Task DeleteAsync(string service, string url, CancellationToken ct)
    {
        using var response = await factory.CreateClient(service).DeleteAsync(url, ct);
        response.EnsureSuccessStatusCode();
    }
}
