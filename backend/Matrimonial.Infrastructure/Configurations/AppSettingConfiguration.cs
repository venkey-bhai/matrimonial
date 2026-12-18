using Matrimonial.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Matrimonial.Infrastructure.Configurations;

public sealed class AppSettingConfiguration : IEntityTypeConfiguration<AppSetting>
{
    public void Configure(EntityTypeBuilder<AppSetting> builder)
    {
        builder.ToTable("app_settings");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.MatrimonialName).IsRequired().HasMaxLength(200);
        builder.Property(s => s.SupportEmail).HasMaxLength(200);
        builder.Property(s => s.ContactPhone).HasMaxLength(64);
        builder.Property(s => s.OfficeHours).HasMaxLength(200);
        builder.Property(s => s.AddressLine1).HasMaxLength(300);
        builder.Property(s => s.AddressLine2).HasMaxLength(300);
        builder.Property(s => s.City).HasMaxLength(120);
        builder.Property(s => s.State).HasMaxLength(120);
        builder.Property(s => s.PostalCode).HasMaxLength(32);
        builder.Property(s => s.Country).HasMaxLength(120);
        builder.Property(s => s.SupportNotice).HasMaxLength(1000);
        builder.Property(s => s.AboutSectionsJson).IsRequired();
    }
}
