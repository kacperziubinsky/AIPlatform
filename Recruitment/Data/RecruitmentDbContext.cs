using Microsoft.EntityFrameworkCore;
using Recruitment.Models;

namespace Recruitment.Data;

public class RecruitmentDbContext : DbContext
{
    public RecruitmentDbContext(DbContextOptions<RecruitmentDbContext> options) : base(options)
    {
    }

    public DbSet<JobApplication> Applications => Set<JobApplication>();
    public DbSet<Evaluation> Evaluations => Set<Evaluation>();
    public DbSet<ApplicationStatusChange> StatusChanges => Set<ApplicationStatusChange>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<JobApplication>(e =>
        {
            e.HasKey(a => a.Id);

            e.HasIndex(a => new { a.OfferId, a.ApplicantId }).IsUnique();

            e.Property(a => a.OfferTitle).HasMaxLength(200);
            e.Property(a => a.OfferCompany).HasMaxLength(200);
            e.Property(a => a.CoverLetter).HasMaxLength(3000);
            e.Property(a => a.RecruiterNote).HasMaxLength(1000);

            e.Property(a => a.Status).HasConversion<string>().HasMaxLength(30);
            e.Property(a => a.AiStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(a => a.AiError).HasMaxLength(1000);

            e.HasIndex(a => new { a.AiStatus, a.AiNextAttemptAt });
            e.HasIndex(a => a.RecruiterId);
            e.HasIndex(a => a.ApplicantId);

            e.HasMany(a => a.StatusHistory)
                .WithOne(h => h.Application)
                .HasForeignKey(h => h.ApplicationId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasMany(a => a.Evaluations)
                .WithOne(ev => ev.Application)
                .HasForeignKey(ev => ev.ApplicationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ApplicationStatusChange>(e =>
        {
            e.HasKey(h => h.Id);
            e.HasIndex(h => new { h.ApplicationId, h.ChangedAt });
            e.Property(h => h.FromStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(h => h.ToStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(h => h.ChangedByRole).HasConversion<string>().HasMaxLength(20);
            e.Property(h => h.Note).HasMaxLength(1000);
        });

        modelBuilder.Entity<Evaluation>(e =>
        {
            e.HasKey(ev => ev.Id);
            e.Property(ev => ev.Comment).HasMaxLength(2000);
            e.Property(ev => ev.Source).HasConversion<string>().HasMaxLength(20);

            e.OwnsMany(ev => ev.Breakdown, b =>
            {
                b.ToJson();
                b.Property(x => x.Level).HasConversion<string>();
            });
        });
    }
}