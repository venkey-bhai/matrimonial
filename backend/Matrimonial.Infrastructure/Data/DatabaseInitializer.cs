using Matrimonial.Application.Interfaces;
using Matrimonial.Application.Services;
using Matrimonial.Domain.Entities;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Matrimonial.Infrastructure.Data;

/// <summary>
/// Applies pending EF Core migrations when PostgreSQL is reachable and seeds the
/// single Administrator role/account from environment configuration if supplied.
/// </summary>
public static class DatabaseInitializer
{
    public static async Task TryInitializeAsync(
        IServiceProvider serviceProvider,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var scope = serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            var canConnect = await dbContext.Database.CanConnectAsync(cancellationToken);
            if (!canConnect)
            {
                logger.LogWarning(
                    "PostgreSQL database is not reachable yet. Check DATABASE_* settings in .env and run EF Core migrations.");
                return;
            }

            await dbContext.Database.MigrateAsync(cancellationToken);

            await BackfillMissingDocumentContentsAsync(
                dbContext,
                scope.ServiceProvider.GetRequiredService<IFileStorageService>(),
                logger,
                cancellationToken);

            if (!await dbContext.AppSettings.AnyAsync(cancellationToken))
            {
                dbContext.AppSettings.Add(AppSettingsService.CreateDefaultEntity());
                await dbContext.SaveChangesAsync(cancellationToken);
            }

            var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
            var adminRoleName = nameof(AppRole.Administrator);

            if (!await roleManager.RoleExistsAsync(adminRoleName))
            {
                await roleManager.CreateAsync(new IdentityRole<Guid>(adminRoleName));
            }

            var adminUserId = configuration["ADMIN_USER_ID"];
            var adminEmail = configuration["ADMIN_EMAIL"];
            var adminPassword = configuration["ADMIN_PASSWORD"];

            var userName = !string.IsNullOrWhiteSpace(adminUserId)
                ? adminUserId.Trim()
                : adminEmail?.Trim();

            if (!string.IsNullOrWhiteSpace(userName) &&
                !string.IsNullOrWhiteSpace(adminEmail) &&
                !string.IsNullOrWhiteSpace(adminPassword))
            {
                var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser<Guid>>>();
                var existing = await userManager.FindByNameAsync(userName)
                    ?? await userManager.FindByEmailAsync(adminEmail.Trim());

                if (existing is null)
                {
                    var adminUser = new IdentityUser<Guid>
                    {
                        Id = Guid.NewGuid(),
                        UserName = userName,
                        Email = adminEmail.Trim(),
                        EmailConfirmed = true
                    };

                    var createResult = await userManager.CreateAsync(adminUser, adminPassword);
                    if (createResult.Succeeded)
                    {
                        await userManager.AddToRoleAsync(adminUser, adminRoleName);
                        logger.LogInformation(
                            "Seeded single Administrator account (UserId: {UserId}, Email: {AdminEmail}).",
                            userName,
                            adminEmail.Trim());
                    }
                    else
                    {
                        logger.LogWarning(
                            "Failed to seed Administrator account: {Errors}",
                            string.Join("; ", createResult.Errors.Select(e => e.Description)));
                    }
                }
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "Database initialization skipped because PostgreSQL connection/migration could not complete.");
        }
    }

    private static async Task BackfillMissingDocumentContentsAsync(
        ApplicationDbContext dbContext,
        IFileStorageService fileStorage,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        var missingDocs = await dbContext.ProfileDocuments
            .AsNoTracking()
            .Where(d => d.Content == null)
            .Select(d => new { d.Id, d.StoredRelativePath })
            .ToListAsync(cancellationToken);

        if (missingDocs.Count == 0)
        {
            return;
        }

        var backfilledCount = 0;
        foreach (var doc in missingDocs)
        {
            var absPath = fileStorage.GetAbsolutePath(doc.StoredRelativePath);
            if (!File.Exists(absPath))
            {
                continue;
            }

            var bytes = await File.ReadAllBytesAsync(absPath, cancellationToken);
            if (bytes.Length == 0)
            {
                continue;
            }

            dbContext.ProfileDocumentContents.Add(new ProfileDocumentContent
            {
                DocumentId = doc.Id,
                Data = bytes
            });
            backfilledCount++;
        }

        if (backfilledCount > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Backfilled {Count} existing document(s) from local storage into PostgreSQL.",
                backfilledCount);
        }
    }
}
