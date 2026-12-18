using Matrimonial.Domain.Entities;

namespace Matrimonial.Application.Interfaces;

public interface IAppSettingsRepository
{
    Task<AppSetting?> GetAsync(CancellationToken cancellationToken = default);
    Task<AppSetting> UpsertAsync(AppSetting settings, CancellationToken cancellationToken = default);
}
