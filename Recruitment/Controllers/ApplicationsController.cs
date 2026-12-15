using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Recruitment.DTOs;
using Recruitment.Services;
using Recruitment.Extensions;

namespace Recruitment.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class ApplicationsController : ControllerBase
{
    private readonly IApplicationService _applicationService;

    public ApplicationsController(IApplicationService applicationService)
    {
        _applicationService = applicationService;
    }

    [HttpPost("applications")]
    [Authorize(Roles = "Applicant")]
    public async Task<IActionResult> CreateAsync(CreateApplicationRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var application = await _applicationService.CreateAsync(userId.Value, request);
        return application is null
            ? Problem(detail: "You have already applied for this offer.", statusCode: StatusCodes.Status409Conflict, title: "Conflict")
            : StatusCode(201, application);
    }

    [HttpGet("applications/me")]
    [Authorize(Roles = "Applicant")]
    public async Task<IActionResult> GetMineAsync()
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        return Ok(await _applicationService.GetMyApplicationsAsync(userId.Value));
    }

    [HttpDelete("applications/{id:guid}")]
    [Authorize(Roles = "Applicant")]
    public async Task<IActionResult> WithdrawAsync(Guid id)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var withdrawn = await _applicationService.WithdrawAsync(userId.Value, id);
        return withdrawn ? NoContent() : NotFound();
    }

    [HttpGet("offers/{offerId:guid}/applications")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> GetForOfferAsync(Guid offerId)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        return Ok(await _applicationService.GetForOfferAsync(userId.Value, offerId));
    }

    [HttpGet("applications/{id:guid}")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> GetByIdAsync(Guid id)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var application = await _applicationService.GetByIdAsync(userId.Value, id);
        return application is null ? NotFound() : Ok(application);
    }

    [HttpGet("applications/{id:guid}/candidate")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> GetCandidateAsync(Guid id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var candidate = await _applicationService.GetCandidateAsync(userId.Value, id, ct);
        return candidate is null ? NotFound() : Ok(candidate);
    }

    [HttpGet("applications/{id:guid}/cv/file")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> DownloadCvAsync(Guid id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var file = await _applicationService.GetCvFileAsync(userId.Value, id, ct);
        return file is null ? NotFound() : File(file.Content, file.ContentType, file.FileName);
    }

    [HttpPatch("applications/{id:guid}/status")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> ChangeStatusAsync(Guid id, ChangeStatusRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var changed = await _applicationService.ChangeStatusAsync(userId.Value, id, request);
        return changed ? NoContent() : NotFound();
    }

    [HttpPost("applications/{id:guid}/ai-evaluation")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> RequestAiEvaluationAsync(Guid id, [FromBody] RequestAiEvaluationRequest? request)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var requested = await _applicationService.RequestAiEvaluationAsync(userId.Value, id, request?.Comment);
        return requested ? Accepted() : NotFound();
    }

    [HttpPost("applications/{id:guid}/evaluations")]
    [Authorize(Roles = "Recruiter")]
    public async Task<IActionResult> AddEvaluationAsync(Guid id, CreateEvaluationRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var evaluation = await _applicationService.AddEvaluationAsync(userId.Value, id, request);
        return evaluation is null ? NotFound() : StatusCode(201, evaluation);
    }

    [HttpPost("offers/{offerId:guid}/cv-analysis")]
    [Authorize(Roles = "Applicant")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> AnalyseCvAsync(Guid offerId, IFormFile file, CancellationToken ct)
    {
        var analysis = await _applicationService.AnalyseCvAsync(offerId, file, ct);
        return analysis is null ? NotFound() : Ok(analysis);
    }
}
