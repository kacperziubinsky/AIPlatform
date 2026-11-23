using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Offer.DTOs;
using Offer.Services;
using Offer.Extensions;

namespace Offer.Controllers;

[ApiController]
[Route("offers")]
public class OfferController : ControllerBase
{
    private readonly IOfferService _offerService;

    public OfferController(IOfferService offerService)
    {
        _offerService = offerService;
    }

    [HttpPost]
    [Authorize(Roles = "Recruiter")]
    public async Task<ActionResult<OfferResponse>> CreateOffer([FromBody] CreateOfferRequest request)
    {
        var userId = User.GetUserId();
        if (userId == null)
            return Unauthorized();

        var offer = await _offerService.CreateOfferAsync(request, userId.Value);
        return CreatedAtAction(nameof(GetOfferById), new { id = offer.Id }, offer);
    }

    [HttpGet("mine")]
    [Authorize(Roles = "Recruiter")]
    public async Task<ActionResult<List<OfferResponse>>> GetMyOffers()
    {
        var userId = User.GetUserId();
        if (userId == null)
            return Unauthorized();

        return Ok(await _offerService.GetOffersByAuthorAsync(userId.Value));
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<OfferResponse>>> GetOffers([FromQuery] OfferFilterRequest? filter)
    {
        return Ok(await _offerService.GetOffersAsync(filter));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OfferResponse>> GetOfferById(Guid id, [FromQuery] bool includeDeleted = false)
    {
        var offer = await _offerService.GetOfferByIdAsync(id, includeDeleted);
        return offer is null ? NotFound() : Ok(offer);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Recruiter")]
    public async Task<ActionResult<OfferResponse>> UpdateOffer(Guid id, [FromBody] UpdateOfferRequest request)
    {
        var userId = User.GetUserId();
        if (userId == null)
            return Unauthorized();

        return Ok(await _offerService.UpdateOfferAsync(id, request, userId.Value));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> DeleteOffer(Guid id)
    {
        var userId = User.GetUserId();
        if (userId == null)
            return Unauthorized();

        await _offerService.DeleteOfferAsync(id, userId.Value);
        return NoContent();
    }
}
