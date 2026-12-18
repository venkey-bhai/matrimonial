using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IAppSettingsService
{
    Task<AppSettingsDto> GetSettingsAsync(CancellationToken cancellationToken = default);
    Task<AppSettingsDto> UpdateSettingsAsync(
        UpdateAppSettingsRequestDto request,
        CancellationToken cancellationToken = default);
}
