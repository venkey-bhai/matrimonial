using Matrimonial.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Matrimonial.Infrastructure.Configurations;

public sealed class ProfileDocumentContentConfiguration : IEntityTypeConfiguration<ProfileDocumentContent>
{
    public void Configure(EntityTypeBuilder<ProfileDocumentContent> builder)
    {
        builder.ToTable("profile_document_contents");

        builder.HasKey(c => c.DocumentId);

        builder.Property(c => c.Data)
            .IsRequired();

        builder.HasOne(c => c.Document)
            .WithOne(d => d.Content)
            .HasForeignKey<ProfileDocumentContent>(c => c.DocumentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
