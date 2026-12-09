using Matrimonial.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Matrimonial.Infrastructure.Configurations;

public sealed class ProfileUpdateLogConfiguration : IEntityTypeConfiguration<ProfileUpdateLog>
{
    public void Configure(EntityTypeBuilder<ProfileUpdateLog> builder)
    {
        builder.ToTable("profile_update_logs");

        builder.HasKey(l => l.Id);

        builder.Property(l => l.Message)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(l => l.UpdatedBy)
            .IsRequired()
            .HasMaxLength(150);

        builder.HasIndex(l => new { l.ProfileId, l.CreatedAtUtc });

        builder.HasOne(l => l.Profile)
            .WithMany(p => p.UpdateLogs)
            .HasForeignKey(l => l.ProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
