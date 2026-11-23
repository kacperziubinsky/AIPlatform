namespace Auth.Services;

public interface IUserServiceClient
{
    Task CreateUserAsync(Guid userId, CancellationToken ct = default);
    Task DeleteUserAsync(Guid userId, CancellationToken ct = default);
}
