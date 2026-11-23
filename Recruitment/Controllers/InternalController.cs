using Microsoft.AspNetCore.Mvc;
using Recruitment.Services;
using Recruitment.Infrastructure;

namespace Recruitment.Controllers;

[ApiController]
[Route("internal")]
[RequireInternalApiKey]
public class InternalController : ControllerBase
{
    private readonly IApplicationService _applicationService;

    public InternalController(IApplicationService applicationService)
    {
        _applicationService = applicationService;
    }

    [HttpGet("recruiters/{recruiterId:guid}/applicants")]
    public async Task<ActionResult<List<Guid>>> GetApplicantIdsAsync(Guid recruiterId) =>
        Ok(await _applicationService.GetApplicantIdsAsync(recruiterId));

    [HttpDelete("users/{userId:guid}")]
    public async Task<IActionResult> DeleteUserDataAsync(Guid userId)
    {
        await _applicationService.DeleteUserDataAsync(userId);
        return NoContent();
    }
}
