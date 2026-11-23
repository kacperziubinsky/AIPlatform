using Auth.DTOs;

namespace Auth.Services;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task DeleteAccountAsync(Guid userId, CancellationToken ct = default);
}
