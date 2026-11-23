using Auth.Models.Enums;

namespace Auth.Models;

public class User
{
    public Guid Id { get; set; }
    public required string Email { get; init; }
    public string Password { get; set; } = "";
    public Role Role { get; init; }
    public bool Active { get; set; }
}
