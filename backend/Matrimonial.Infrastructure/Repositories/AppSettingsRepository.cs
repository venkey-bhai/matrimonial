using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Entities;
using Matrimonial.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Matrimonial.Infrastructure.Repositories;

public sealed class AppSettingsRepository : IAppSettingsRepository
{
    private readonly ApplicationDbContext _dbContext;

    public AppSettingsRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task<AppSetting?> GetAsync(CancellationToken cancellationToken = default) =>
        _dbContext.AppSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == AppSetting.SingletonId, cancellationToken);

    public async Task<AppSetting> UpsertAsync(
        AppSetting settings,
        CancellationToken cancellationToken = default)
    {
        settings.Id = AppSetting.SingletonId;

        var existing = await _dbContext.AppSettings
            .FirstOrDefaultAsync(s => s.Id == AppSetting.SingletonId, cancellationToken);

        if (existing is null)
        {
            _dbContext.AppSettings.Add(settings);
        }
        else
        {
            existing.MatrimonialName = settings.MatrimonialName;
            existing.SupportEmail = settings.SupportEmail;
            existing.ContactPhone = settings.ContactPhone;
            existing.OfficeHours = settings.OfficeHours;
            existing.AddressLine1 = settings.AddressLine1;
            existing.AddressLine2 = settings.AddressLine2;
            existing.City = settings.City;
            existing.State = settings.State;
            existing.PostalCode = settings.PostalCode;
            existing.Country = settings.Country;
            existing.SupportNotice = settings.SupportNotice;
            existing.AboutSectionsJson = settings.AboutSectionsJson;
            existing.EnableDeleteButtons = settings.EnableDeleteButtons;
            existing.UpdatedAtUtc = settings.UpdatedAtUtc;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        return existing ?? settings;
    }
}
