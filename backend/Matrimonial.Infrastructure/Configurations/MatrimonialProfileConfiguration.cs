using Matrimonial.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Matrimonial.Infrastructure.Configurations;

public sealed class MatrimonialProfileConfiguration : IEntityTypeConfiguration<MatrimonialProfile>
{
    public void Configure(EntityTypeBuilder<MatrimonialProfile> builder)
    {
        builder.ToTable("matrimonial_profiles");

        builder.HasKey(p => p.Id);

        builder.Property(p => p.ProfileCode)
            .IsRequired()
            .HasMaxLength(32);

        builder.HasIndex(p => p.ProfileCode)
            .IsUnique();

        // Personal Information
        builder.Property(p => p.FullName)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(p => p.Gender)
            .HasConversion<string>()
            .HasMaxLength(16)
            .IsRequired();

        builder.Property(p => p.MaritalStatus)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(p => p.Complexion)
            .HasMaxLength(64);

        builder.Property(p => p.Religion)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(p => p.Caste)
            .HasMaxLength(64);

        builder.Property(p => p.SubCaste)
            .HasMaxLength(64);

        builder.Property(p => p.Gothram)
            .HasMaxLength(64);

        builder.Property(p => p.StarNakshatra)
            .HasMaxLength(64);

        builder.Property(p => p.MotherTongue)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(p => p.Education)
            .IsRequired()
            .HasMaxLength(160);

        builder.Property(p => p.Occupation)
            .IsRequired()
            .HasMaxLength(160);

        builder.Property(p => p.AnnualIncome)
            .HasMaxLength(64);

        builder.Property(p => p.City)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.State)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.Country)
            .IsRequired()
            .HasMaxLength(80);

        builder.Property(p => p.ContactPhone)
            .HasMaxLength(32);

        builder.Property(p => p.AboutMe)
            .HasMaxLength(2000);

        // Parents Details
        builder.Property(p => p.FatherName)
            .HasMaxLength(150);

        builder.Property(p => p.FatherOccupation)
            .HasMaxLength(150);

        builder.Property(p => p.MotherName)
            .HasMaxLength(150);

        builder.Property(p => p.MotherOccupation)
            .HasMaxLength(150);

        builder.Property(p => p.FamilyType)
            .HasMaxLength(64);

        builder.Property(p => p.FamilyValues)
            .HasMaxLength(64);

        builder.Property(p => p.NativePlace)
            .HasMaxLength(150);

        builder.Property(p => p.FamilyDetails)
            .HasMaxLength(2000);

        // Siblings Details
        builder.Property(p => p.SiblingsDetails)
            .HasMaxLength(2000);

        // Partner Requirements & Expectations
        builder.Property(p => p.PartnerPreferences)
            .HasMaxLength(4000);

        builder.Property(p => p.IsActive)
            .HasDefaultValue(true);

        builder.HasIndex(p => new { p.IsPublished, p.IsActive, p.IsArchived });
        builder.HasIndex(p => p.Gender);
        builder.HasIndex(p => p.City);
        builder.HasIndex(p => p.Religion);
        builder.HasIndex(p => p.CreatedAtUtc);
    }
}
