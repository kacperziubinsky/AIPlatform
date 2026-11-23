using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Moq;
using User.DTOs;
using User.Services;

namespace User.Tests;

public class InternalUserControllerTests
{
    private const string ApiKey = "secret-key";

    private readonly Mock<IUserService> _users = new();
    private readonly Mock<ICvService> _cvs = new();

    private Controllers.InternalUserController CreateInternalController() =>
        new(_users.Object, _cvs.Object) { ControllerContext = TestData.ControllerContext(apiKey: ApiKey) };

    [Fact]
    public void Controller_RequiresInternalApiKey() =>
        Assert.NotNull(typeof(Controllers.InternalUserController)
            .GetCustomAttributes(typeof(User.Infrastructure.RequireInternalApiKeyAttribute), inherit: true).SingleOrDefault());


    [Fact]
    public async Task CreateUser_New_Returns201()
    {
        var id = Guid.NewGuid();
        _users.Setup(s => s.CreateUserAsync(id)).ReturnsAsync(true);

        var result = await CreateInternalController().CreateUserAsync(id);

        var status = Assert.IsType<StatusCodeResult>(result);
        Assert.Equal(StatusCodes.Status201Created, status.StatusCode);
    }

    [Fact]
    public async Task CreateUser_AlreadyExists_Returns204()
    {
        _users.Setup(s => s.CreateUserAsync(It.IsAny<Guid>())).ReturnsAsync(false);

        var result = await CreateInternalController().CreateUserAsync(Guid.NewGuid());

        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task CreateUser_EmptyId_Returns400()
    {
        var result = await CreateInternalController().CreateUserAsync(Guid.Empty);

        Assert.Equal(400, Assert.IsType<ObjectResult>(result).StatusCode);
    }


    [Fact]
    public async Task GetCv_Existing_Returns200()
    {
        var userId = Guid.NewGuid();
        var cvId = Guid.NewGuid();
        var cv = TestData.CvDetails();
        _cvs.Setup(s => s.GetCvAsync(userId, cvId, true)).ReturnsAsync(cv);

        var result = await CreateInternalController().GetCvAsync(userId, cvId, includeDeleted: true);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(cv, ok.Value);
    }

    [Fact]
    public async Task GetCv_Missing_Returns404()
    {
        var result = await CreateInternalController().GetCvAsync(Guid.NewGuid(), Guid.NewGuid());

        Assert.IsType<NotFoundResult>(result.Result);
    }


    [Fact]
    public async Task GetUser_Existing_Returns200()
    {
        var id = Guid.NewGuid();
        var user = TestData.UserResponse(id);
        _users.Setup(s => s.GetUserAsync(id)).ReturnsAsync(user);

        var result = await CreateInternalController().GetUserAsync(id);

        Assert.Same(user, Assert.IsType<OkObjectResult>(result.Result).Value);
    }

    [Fact]
    public async Task DeleteUser_Existing_Returns204()
    {
        var id = Guid.NewGuid();
        _cvs.Setup(s => s.DeleteUserDataAsync(id)).ReturnsAsync(true);

        Assert.IsType<NoContentResult>(await CreateInternalController().DeleteUserAsync(id));
    }

    [Fact]
    public async Task DeleteUser_Unknown_Returns404() =>
        Assert.IsType<NotFoundResult>(await CreateInternalController().DeleteUserAsync(Guid.NewGuid()));

    [Fact]
    public async Task GetCvFile_Existing_ReturnsFile()
    {
        var userId = Guid.NewGuid();
        var cvId = Guid.NewGuid();
        _cvs.Setup(s => s.OpenCvFileAsync(userId, cvId))
            .ReturnsAsync(new CvFile(new MemoryStream(TestData.PdfBytes), "cv.pdf", "application/pdf"));

        var result = await CreateInternalController().GetCvFileAsync(userId, cvId);

        var file = Assert.IsType<FileStreamResult>(result);
        Assert.Equal("cv.pdf", file.FileDownloadName);
        Assert.Equal("application/pdf", file.ContentType);
    }
}
