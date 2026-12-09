using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IAuthService
{
    Task<AdminLoginResponseDto?> LoginAsync(
        AdminLoginRequestDto request,
        CancellationToken cancellationToken = default);

    Task<PasswordResetResultDto> ResetPasswordAsync(
        ResetPasswordRequestDto request,
        CancellationToken cancellationToken = default);

    Task<PasswordResetResultDto> ChangePasswordAsync(
        string userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default);
}
