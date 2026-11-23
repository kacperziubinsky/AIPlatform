using Offer.DTOs;

namespace Offer.Services;

public interface IOfferService
{
    Task<OfferResponse> CreateOfferAsync(CreateOfferRequest request, Guid userId);

    Task<OfferResponse?> GetOfferByIdAsync(Guid id, bool includeDeleted = false);

    Task<PagedResponse<OfferResponse>> GetOffersAsync(OfferFilterRequest? filter = null);

    Task<List<OfferResponse>> GetOffersByAuthorAsync(Guid authorId);

    Task<OfferResponse?> UpdateOfferAsync(Guid id, UpdateOfferRequest request, Guid userId);

    Task<bool> DeleteOfferAsync(Guid id, Guid userId);

    Task<int> DeleteAuthorOffersAsync(Guid authorId);
}
