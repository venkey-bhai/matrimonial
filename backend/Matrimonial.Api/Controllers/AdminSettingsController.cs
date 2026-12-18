using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Matrimonial.Api.Controllers;

[ApiController]
[Route("api/v1/admin/settings")]
[Authorize(Roles = nameof(AppRole.Administrator))]
public sealed class AdminSettingsController : ControllerBase
{
    private readonly IAppSettingsService _settingsService;

    public AdminSettingsController(IAppSettingsService settingsService)
    {
        _settingsService = settingsService;
    }

    [HttpPut]
    [ProducesResponseType(typeof(AppSettingsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AppSettingsDto>> Update(
        [FromBody] UpdateAppSettingsRequestDto request,
        CancellationToken cancellationToken)
    {
        var updated = await _settingsService.UpdateSettingsAsync(request, cancellationToken);
        return Ok(updated);
    }
}
