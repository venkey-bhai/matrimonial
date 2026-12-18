using Matrimonial.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Matrimonial.Infrastructure.Data;

/// <summary>
/// Entity Framework Core database context configured for PostgreSQL and ASP.NET Core Identity.
/// </summary>
public class ApplicationDbContext : IdentityDbContext<IdentityUser<Guid>, IdentityRole<Guid>, Guid>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<MatrimonialProfile> MatrimonialProfiles => Set<MatrimonialProfile>();
    public DbSet<ProfileDocument> ProfileDocuments => Set<ProfileDocument>();
    public DbSet<ProfileDocumentContent> ProfileDocumentContents => Set<ProfileDocumentContent>();
    public DbSet<ProfileUpdateLog> ProfileUpdateLogs => Set<ProfileUpdateLog>();
    public DbSet<AppSetting> AppSettings => Set<AppSetting>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
