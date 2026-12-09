namespace Matrimonial.Application.DTOs;

public sealed record AdminLoginRequestDto(
    string? UserId,
    string? Email,
    string Password
);

public sealed record AdminLoginResponseDto(
    string AccessToken,
    DateTime ExpiresAtUtc,
    string UserId,
    string Email,
    string Role
);

public sealed record ResetPasswordRequestDto(
    string UserIdOrEmail,
    string? CurrentPassword,
    string? RecoveryKey,
    string NewPassword
);

public sealed record ChangePasswordRequestDto(
    string CurrentPassword,
    string NewPassword
);

public sealed record PasswordResetResultDto(
    bool Succeeded,
    string Message,
    IReadOnlyList<string> Errors
);
