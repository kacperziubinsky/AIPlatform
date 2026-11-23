using Microsoft.AspNetCore.Mvc;
using User.Infrastructure;
using User.DTOs;
using User.Services;

namespace User.Controllers;

[ApiController]
[Route("internal/users")]
[RequireInternalApiKey]
public class InternalUserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ICvService _cvService;

    public InternalUserController(IUserService userService, ICvService cvService)
    {
        _userService = userService;
        _cvService = cvService;
    }

    [HttpPost("{userId:guid}")]
    public async Task<IActionResult> CreateUserAsync(Guid userId)
    {
        if (userId == Guid.Empty)
            return Problem(detail: "UserId is required.", statusCode: StatusCodes.Status400BadRequest);

        var created = await _userService.CreateUserAsync(userId);
        return created ? StatusCode(201) : NoContent();
    }

    [HttpGet("{userId:guid}")]
    public async Task<ActionResult<UserResponse>> GetUserAsync(Guid userId)
    {
        var user = await _userService.GetUserAsync(userId);
        return user is null ? NotFound() : Ok(user);
    }

    [HttpDelete("{userId:guid}")]
    public async Task<IActionResult> DeleteUserAsync(Guid userId)
    {
        var deleted = await _cvService.DeleteUserDataAsync(userId);
        return deleted ? NoContent() : NotFound();
    }

    [HttpGet("{userId:guid}/cvs/{cvId:guid}")]
    public async Task<ActionResult<CvDetailsResponse>> GetCvAsync(Guid userId, Guid cvId, [FromQuery] bool includeDeleted = false)
    {
        var cv = await _cvService.GetCvAsync(userId, cvId, includeDeleted);
        return cv is null ? NotFound() : Ok(cv);
    }

    [HttpGet("{userId:guid}/cvs/{cvId:guid}/file")]
    public async Task<IActionResult> GetCvFileAsync(Guid userId, Guid cvId)
    {
        var file = await _cvService.OpenCvFileAsync(userId, cvId);
        return file is null ? NotFound() : File(file.Content, file.ContentType, file.FileName);
    }
}
