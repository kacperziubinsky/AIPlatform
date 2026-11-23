using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using User.Extensions;
using User.DTOs;
using User.Services;

namespace User.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IRecruitmentServiceClient _recruitment;

    public UserController(IUserService userService, IRecruitmentServiceClient recruitment)
    {
        _userService = userService;
        _recruitment = recruitment;
    }

    [HttpGet]
    [Authorize(Roles = "Recruiter")]
    public async Task<ActionResult<List<UserResponse>>> GetCandidatesAsync(CancellationToken ct)
    {
        var recruiterId = User.GetUserId();
        if (recruiterId is null)
            return Unauthorized();

        var applicantIds = await _recruitment.GetApplicantIdsAsync(recruiterId.Value, ct);
        return Ok(await _userService.GetUsersAsync(applicantIds));
    }

    [HttpGet("{id:guid}")]
    [Authorize(Roles = "Recruiter")]
    public async Task<ActionResult<UserResponse>> GetCandidateAsync(Guid id, CancellationToken ct)
    {
        var recruiterId = User.GetUserId();
        if (recruiterId is null)
            return Unauthorized();

        var applicantIds = await _recruitment.GetApplicantIdsAsync(recruiterId.Value, ct);
        if (!applicantIds.Contains(id))
            return NotFound();

        var user = await _userService.GetUserAsync(id);
        return user is null ? NotFound() : Ok(user);
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> GetMeAsync()
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var user = await _userService.GetUserAsync(userId.Value);
        return user is null ? NotFound() : Ok(user);
    }

    [HttpPut("me")]
    public async Task<ActionResult<UserResponse>> UpdateMeAsync(UpdateUserRequest request)
    {
        var userId = User.GetUserId();
        if (userId is null)
            return Unauthorized();

        var user = await _userService.UpdateUserAsync(userId.Value, request);
        return Ok(user);
    }
}
