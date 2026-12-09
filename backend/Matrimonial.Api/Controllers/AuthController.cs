using System.Security.Claims;
using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Matrimonial.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    /// <summary>
    /// Authenticates the single Administrator account using User ID or Email and issues a JWT bearer token.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AdminLoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AdminLoginResponseDto>> Login(
        [FromBody] AdminLoginRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.LoginAsync(request, cancellationToken);
        if (result is null)
        {
            _logger.LogWarning(
                "Failed administrator login attempt for {Identifier}.",
                request.UserId ?? request.Email);
            return Unauthorized(new { message = "Invalid administrator User ID / Email or password." });
        }

        _logger.LogInformation("Administrator signed in: {UserId}.", result.UserId);
        return Ok(result);
    }

    /// <summary>
    /// Resets the Administrator password after verifying CurrentPassword or ADMIN_RECOVERY_KEY.
    /// </summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PasswordResetResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(PasswordResetResultDto), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PasswordResetResultDto>> ResetPassword(
        [FromBody] ResetPasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.ResetPasswordAsync(request, cancellationToken);
        if (!result.Succeeded)
        {
            _logger.LogWarning("Administrator password reset failed for {Identifier}.", request.UserIdOrEmail);
            return BadRequest(result);
        }

        _logger.LogInformation("Administrator password reset completed for {Identifier}.", request.UserIdOrEmail);
        return Ok(result);
    }

    /// <summary>
    /// Changes the password for the currently signed-in Administrator.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize(Roles = nameof(AppRole.Administrator))]
    [ProducesResponseType(typeof(PasswordResetResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(PasswordResetResultDto), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PasswordResetResultDto>> ChangePassword(
        [FromBody] ChangePasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        var result = await _authService.ChangePasswordAsync(userId, request, cancellationToken);
        return result.Succeeded ? Ok(result) : BadRequest(result);
    }
}
