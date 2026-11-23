using Microsoft.AspNetCore.Mvc;
using Offer.Services;
using Offer.Infrastructure;

namespace Offer.Controllers;

[ApiController]
[Route("internal")]
[RequireInternalApiKey]
public class InternalOfferController : ControllerBase
{
    private readonly IOfferService _offerService;

    public InternalOfferController(IOfferService offerService)
    {
        _offerService = offerService;
    }

    [HttpDelete("authors/{authorId:guid}/offers")]
    public async Task<IActionResult> DeleteAuthorOffers(Guid authorId)
    {
        await _offerService.DeleteAuthorOffersAsync(authorId);
        return NoContent();
    }
}
