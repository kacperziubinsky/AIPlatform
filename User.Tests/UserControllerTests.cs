using Microsoft.AspNetCore.Mvc;
using Moq;
using User.DTOs;
using User.Services;

namespace User.Tests;

public class UserControllerTests
{
    private readonly Mock<IUserService> _service = new();
    private readonly Mock<IRecruitmentServiceClient> _recruitment = new();

    private Controllers.UserController CreateUserController(Guid? userId = null) =>
        new(_service.Object, _recruitment.Object) { ControllerContext = TestData.ControllerContext(userId) };

    private void RecruiterHasApplicants(Guid recruiterId, params Guid[] applicantIds) =>
        _recruitment.Setup(r => r.GetApplicantIdsAsync(recruiterId, It.IsAny<CancellationToken>()))
                    .ReturnsAsync(applicantIds);


    [Fact]
    public async Task GetCandidates_ReturnsOnlyApplicantsOfTheRecruitersOffers()
    {
        var recruiterId = Guid.NewGuid();
        var applicant = Guid.NewGuid();
        RecruiterHasApplicants(recruiterId, applicant);
        var users = new List<UserResponse> { TestData.UserResponse(applicant) };
        _service.Setup(s => s.GetUsersAsync(It.Is<IReadOnlyCollection<Guid>>(ids => ids.SequenceEqual(new[] { applicant }))))
                .ReturnsAsync(users);

        var result = await CreateUserController(recruiterId).GetCandidatesAsync(CancellationToken.None);

        Assert.Same(users, Assert.IsType<OkObjectResult>(result.Result).Value);
    }

    [Fact]
    public async Task GetCandidates_NoUserClaim_ReturnsUnauthorized()
    {
        var result = await CreateUserController(userId: null).GetCandidatesAsync(CancellationToken.None);

        Assert.IsType<UnauthorizedResult>(result.Result);
    }

    [Fact]
    public async Task GetCandidate_ApplicantOfRecruiter_Returns200()
    {
        var recruiterId = Guid.NewGuid();
        var id = Guid.NewGuid();
        RecruiterHasApplicants(recruiterId, id);
        var user = TestData.UserResponse(id);
        _service.Setup(s => s.GetUserAsync(id)).ReturnsAsync(user);

        var result = await CreateUserController(recruiterId).GetCandidateAsync(id, CancellationToken.None);

        Assert.Same(user, Assert.IsType<OkObjectResult>(result.Result).Value);
    }

    [Fact]
    public async Task GetCandidate_NotAnApplicantOfRecruiter_Returns404()
    {
        var recruiterId = Guid.NewGuid();
        var id = Guid.NewGuid();
        RecruiterHasApplicants(recruiterId);
        _service.Setup(s => s.GetUserAsync(id)).ReturnsAsync(TestData.UserResponse(id));

        var result = await CreateUserController(recruiterId).GetCandidateAsync(id, CancellationToken.None);

        Assert.IsType<NotFoundResult>(result.Result);
        _service.Verify(s => s.GetUserAsync(It.IsAny<Guid>()), Times.Never);
    }

    [Fact]
    public async Task GetMe_Existing_Returns200()
    {
        var userId = Guid.NewGuid();
        var user = TestData.UserResponse(userId);
        _service.Setup(s => s.GetUserAsync(userId)).ReturnsAsync(user);

        var result = await CreateUserController(userId).GetMeAsync();

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(user, ok.Value);
    }

    [Fact]
    public async Task GetMe_Missing_Returns404()
    {
        var result = await CreateUserController(Guid.NewGuid()).GetMeAsync();

        Assert.IsType<NotFoundResult>(result.Result);
    }

    [Fact]
    public async Task GetMe_NoUserClaim_ReturnsUnauthorized()
    {
        var result = await CreateUserController(userId: null).GetMeAsync();

        Assert.IsType<UnauthorizedResult>(result.Result);
    }


    [Fact]
    public async Task UpdateMe_Valid_Returns200()
    {
        var userId = Guid.NewGuid();
        var user = TestData.UserResponse(userId);
        _service.Setup(s => s.UpdateUserAsync(userId, It.IsAny<UpdateUserRequest>())).ReturnsAsync(user);

        var result = await CreateUserController(userId).UpdateMeAsync(TestData.UpdateRequest());

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(user, ok.Value);
    }

    [Fact]
    public async Task UpdateMe_NoUserClaim_ReturnsUnauthorized()
    {
        var result = await CreateUserController(userId: null).UpdateMeAsync(TestData.UpdateRequest());

        Assert.IsType<UnauthorizedResult>(result.Result);
        _service.Verify(s => s.UpdateUserAsync(It.IsAny<Guid>(), It.IsAny<UpdateUserRequest>()), Times.Never);
    }
}
