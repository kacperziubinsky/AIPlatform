using Recruitment.Models.Enums;

namespace Recruitment.Models;

public class ApplicationStatusChange
{
    public Guid Id { get; set; }
    public Guid ApplicationId { get; set; }

    public ApplicationStatus? FromStatus { get; set; }
    public ApplicationStatus ToStatus { get; set; }

    public Guid ChangedBy { get; set; }
    public StatusChangeActor ChangedByRole { get; set; }
    public string? Note { get; set; }

    public DateTime ChangedAt { get; set; }

    public JobApplication Application { get; set; } = null!;
}

public enum StatusChangeActor
{
    Applicant,
    Recruiter
}
