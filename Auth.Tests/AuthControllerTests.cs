using Auth.Models;
using System.Security.Authentication;
using Auth.DTOs;
using Auth.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace Auth.Tests;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _service = new();

    private Controllers.AuthController CreateAuthController() => new(_service.Object);


    [Fact]
    public async Task Login_Valid_Returns200()
    {
        var response = TestData.Response();
        _service.Setup(s => s.LoginAsync(It.IsAny<LoginRequest>())).ReturnsAsync(response);

        var result = await CreateAuthController().Login(TestData.LoginRequest());

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task Login_InvalidCredentials_Returns401()
    {
        _service.Setup(s => s.LoginAsync(It.IsAny<LoginRequest>()))
                .ThrowsAsync(new InvalidCredentialException());

        await Assert.ThrowsAsync<InvalidCredentialException>(() => CreateAuthController().Login(TestData.LoginRequest(password: "wrong")));
    }


    [Fact]
    public async Task Register_Valid_Returns200()
    {
        var response = TestData.Response();
        _service.Setup(s => s.RegisterAsync(It.IsAny<RegisterRequest>())).ReturnsAsync(response);

        var result = await CreateAuthController().Register(TestData.RegisterRequest());

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task Register_EmailTaken_Returns409()
    {
        _service.Setup(s => s.RegisterAsync(It.IsAny<RegisterRequest>()))
                .ThrowsAsync(new InvalidOperationException("Email already exists."));

        await Assert.ThrowsAsync<InvalidOperationException>(() => CreateAuthController().Register(TestData.RegisterRequest()));
    }

    [Fact]
    public async Task Register_UserServiceDown_Returns502()
    {
        _service.Setup(s => s.RegisterAsync(It.IsAny<RegisterRequest>()))
                .ThrowsAsync(new HttpRequestException());

        await Assert.ThrowsAsync<HttpRequestException>(() => CreateAuthController().Register(TestData.RegisterRequest()));
    }

    [Fact]
    public async Task DeleteMe_Valid_Returns204()
    {
        var userId = Guid.NewGuid();
        var controller = CreateAuthController();
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new System.Security.Claims.ClaimsPrincipal(new System.Security.Claims.ClaimsIdentity(
                    [new System.Security.Claims.Claim("sub", userId.ToString())], "test"))
            }
        };

        var result = await controller.DeleteMe(CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        _service.Verify(s => s.DeleteAccountAsync(userId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteMe_NoUserClaim_ReturnsUnauthorized()
    {
        var controller = CreateAuthController();
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() };

        Assert.IsType<UnauthorizedResult>(await controller.DeleteMe(CancellationToken.None));
    }
}
