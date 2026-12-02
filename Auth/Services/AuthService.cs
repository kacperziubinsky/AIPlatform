using Auth.Models;
using System.Security.Authentication;
using Auth.Data;
using Auth.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Auth.Services;

public class AuthService : IAuthService
{
    private const string EmailTakenMessage = "Email already exists.";

    private readonly AuthDbContext _context;
    private readonly IJwtService _jwtService;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IUserServiceClient _userServiceClient;
    private readonly IAccountDataClient _accountDataClient;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        AuthDbContext context,
        IJwtService jwtService,
        IPasswordHasher<User> passwordHasher,
        IUserServiceClient userServiceClient,
        IAccountDataClient accountDataClient,
        ILogger<AuthService> logger)
    {
        _context = context;
        _jwtService = jwtService;
        _passwordHasher = passwordHasher;
        _userServiceClient = userServiceClient;
        _accountDataClient = accountDataClient;
        _logger = logger;
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var email = NormalizeEmail(request.Email);
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null || !user.Active)
        {
            _logger.LogWarning("Login failed: no active account for the given email");
            throw new InvalidCredentialException("Invalid email or password.");
        }

        var result = _passwordHasher.VerifyHashedPassword(user, user.Password, request.Password);

        if (result == PasswordVerificationResult.Failed)
        {
            _logger.LogWarning("Login failed for user {UserId}: wrong password", user.Id);
            throw new InvalidCredentialException("Invalid email or password.");
        }

        _logger.LogInformation("User {UserId} logged in", user.Id);
        return CreateResponse(user);
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        var email = NormalizeEmail(request.Email);

        if (await _context.Users.AnyAsync(u => u.Email == email))
            throw new InvalidOperationException(EmailTakenMessage);

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            Role = request.Role,
            Active = true
        };

        user.Password = _passwordHasher.HashPassword(user, request.Password);

        await _userServiceClient.CreateUserAsync(user.Id);

        _context.Users.Add(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            await TryDeleteProfileAsync(user.Id);
            throw new InvalidOperationException(EmailTakenMessage, ex);
        }

        _logger.LogInformation("User {UserId} registered as {Role}", user.Id, user.Role);
        return CreateResponse(user);
    }

    public async Task DeleteAccountAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new KeyNotFoundException("Account not found.");

        await _accountDataClient.DeleteUserDataAsync(userId, ct);
        await _userServiceClient.DeleteUserAsync(userId, ct);

        _context.Users.Remove(user);
        await _context.SaveChangesAsync(ct);

        _logger.LogInformation("Account {UserId} deleted", userId);
    }

    private async Task TryDeleteProfileAsync(Guid userId)
    {
        try
        {
            await _userServiceClient.DeleteUserAsync(userId);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "Could not delete profile {UserId} after failed registration; it may be orphaned", userId);
        }
    }

    private AuthResponse CreateResponse(User user)
    {
        var (token, expiresAt) = _jwtService.GenerateToken(user);

        return new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            Email = user.Email
        };
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static bool IsUniqueViolation(DbUpdateException ex) =>
        ex.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation };
}
