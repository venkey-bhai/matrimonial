using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Matrimonial.Infrastructure.Services;

public sealed class AuthService : IAuthService
{
    private readonly UserManager<IdentityUser<Guid>> _userManager;
    private readonly IConfiguration _configuration;

    public AuthService(
        UserManager<IdentityUser<Guid>> userManager,
        IConfiguration configuration)
    {
        _userManager = userManager;
        _configuration = configuration;
    }

    public async Task<AdminLoginResponseDto?> LoginAsync(
        AdminLoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var identifier = !string.IsNullOrWhiteSpace(request.UserId)
            ? request.UserId.Trim()
            : request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(request.Password))
        {
            return null;
        }

        var user = await FindAdministratorAsync(identifier);
        if (user is null)
        {
            return null;
        }

        var validPassword = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!validPassword)
        {
            return null;
        }

        var jwtSecret = _configuration["JWT_SECRET"] ?? _configuration["Jwt:Secret"];
        if (string.IsNullOrWhiteSpace(jwtSecret) || jwtSecret.Length < 32)
        {
            throw new InvalidOperationException(
                "JWT_SECRET must be configured with at least 32 characters before issuing login tokens.");
        }

        var issuer = _configuration["JWT_ISSUER"] ?? _configuration["Jwt:Issuer"] ?? "MatrimonialApp";
        var audience = _configuration["JWT_AUDIENCE"] ?? _configuration["Jwt:Audience"] ?? "MatrimonialAppClients";
        var expiresAt = DateTime.UtcNow.AddHours(8);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.UniqueName, user.UserName ?? identifier),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.UserName ?? identifier),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Role, nameof(AppRole.Administrator))
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);

        return new AdminLoginResponseDto(
            AccessToken: accessToken,
            ExpiresAtUtc: expiresAt,
            UserId: user.UserName ?? user.Id.ToString(),
            Email: user.Email ?? string.Empty,
            Role: nameof(AppRole.Administrator));
    }

    public async Task<PasswordResetResultDto> ResetPasswordAsync(
        ResetPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.UserIdOrEmail) ||
            string.IsNullOrWhiteSpace(request.NewPassword))
        {
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: "User ID / Email and New Password are required.",
                Errors: ["UserIdOrEmail and NewPassword are required."]);
        }

        var user = await FindAdministratorAsync(request.UserIdOrEmail.Trim());
        if (user is null)
        {
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: "Administrator account not found or verification failed.",
                Errors: ["Invalid administrator verification."]);
        }

        var authorized = false;

        if (!string.IsNullOrWhiteSpace(request.CurrentPassword))
        {
            authorized = await _userManager.CheckPasswordAsync(user, request.CurrentPassword);
        }
        else if (!string.IsNullOrWhiteSpace(request.RecoveryKey))
        {
            var configuredKey = _configuration["ADMIN_RECOVERY_KEY"];
            if (!string.IsNullOrWhiteSpace(configuredKey))
            {
                authorized = ConstantTimeEquals(request.RecoveryKey.Trim(), configuredKey.Trim());
            }
        }

        if (!authorized)
        {
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: "Provide a valid Current Password or configured ADMIN_RECOVERY_KEY to reset.",
                Errors: ["Invalid current password or recovery key."]);
        }

        var resetToken = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, resetToken, request.NewPassword);

        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Description).ToList();
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: string.Join(" ", errors),
                Errors: errors);
        }

        return new PasswordResetResultDto(
            Succeeded: true,
            Message: "Administrator password has been reset successfully.",
            Errors: []);
    }

    public async Task<PasswordResetResultDto> ChangePasswordAsync(
        string userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.CurrentPassword) ||
            string.IsNullOrWhiteSpace(request.NewPassword))
        {
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: "Current password and new password are required.",
                Errors: ["CurrentPassword and NewPassword are required."]);
        }

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null || !await _userManager.IsInRoleAsync(user, nameof(AppRole.Administrator)))
        {
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: "Administrator account not found.",
                Errors: ["Administrator account not found."]);
        }

        var result = await _userManager.ChangePasswordAsync(
            user,
            request.CurrentPassword,
            request.NewPassword);

        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Description).ToList();
            return new PasswordResetResultDto(
                Succeeded: false,
                Message: string.Join(" ", errors),
                Errors: errors);
        }

        return new PasswordResetResultDto(
            Succeeded: true,
            Message: "Password changed successfully.",
            Errors: []);
    }

    private async Task<IdentityUser<Guid>?> FindAdministratorAsync(string identifier)
    {
        var user = await _userManager.FindByNameAsync(identifier)
            ?? await _userManager.FindByEmailAsync(identifier);

        if (user is null && Guid.TryParse(identifier, out _))
        {
            user = await _userManager.FindByIdAsync(identifier);
        }

        if (user is null)
        {
            return null;
        }

        return await _userManager.IsInRoleAsync(user, nameof(AppRole.Administrator))
            ? user
            : null;
    }

    private static bool ConstantTimeEquals(string left, string right)
    {
        var leftBytes = Encoding.UTF8.GetBytes(left);
        var rightBytes = Encoding.UTF8.GetBytes(right);
        return leftBytes.Length == rightBytes.Length &&
               CryptographicOperations.FixedTimeEquals(leftBytes, rightBytes);
    }
}
