namespace User.Services;

public interface IRecruitmentServiceClient
{
    Task<IReadOnlyList<Guid>> GetApplicantIdsAsync(Guid recruiterId, CancellationToken ct = default);
}

public class RecruitmentServiceClient(HttpClient client) : IRecruitmentServiceClient
{
    public async Task<IReadOnlyList<Guid>> GetApplicantIdsAsync(Guid recruiterId, CancellationToken ct = default) =>
        await client.GetFromJsonAsync<List<Guid>>($"internal/recruiters/{recruiterId}/applicants", ct) ?? [];
}
