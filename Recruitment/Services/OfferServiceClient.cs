using System.Net;
using Recruitment.DTOs;

namespace Recruitment.Services;

public class OfferServiceClient(HttpClient client) : IOfferServiceClient
{
    public async Task<OfferDto?> GetOfferAsync(Guid offerId, bool includeDeleted = false, CancellationToken ct = default)
    {
        var url = includeDeleted ? $"offers/{offerId}?includeDeleted=true" : $"offers/{offerId}";
        using var response = await client.GetAsync(url, ct);

        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<OfferDto>(ct);
    }
}
