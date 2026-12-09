using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Matrimonial.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
[AllowAnonymous]
public sealed class HealthController : ControllerBase
{
    private readonly IHealthService _healthService;
    private readonly IDatabaseStatusService _databaseStatusService;
    private readonly ILogger<HealthController> _logger;

    public HealthController(
        IHealthService healthService,
        IDatabaseStatusService databaseStatusService,
        ILogger<HealthController> logger)
    {
        _healthService = healthService;
        _databaseStatusService = databaseStatusService;
        _logger = logger;
    }

    /// <summary>
    /// Returns the operational health status of the MatrimonialApp API.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(HealthResponseDto), StatusCodes.Status200OK)]
    public ActionResult<HealthResponseDto> Get()
    {
        _logger.LogInformation("Health check requested at {TimestampUtc}", DateTime.UtcNow);
        return Ok(_healthService.GetHealthStatus());
    }

    /// <summary>
    /// Checks connectivity to the PostgreSQL database.
    /// </summary>
    [HttpGet("db")]
    [ProducesResponseType(typeof(DatabaseStatusDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(DatabaseStatusDto), StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<DatabaseStatusDto>> GetDatabaseStatus(
        CancellationToken cancellationToken)
    {
        var status = await _databaseStatusService.CheckConnectionAsync(cancellationToken);
        return status.Connected
            ? Ok(status)
            : StatusCode(StatusCodes.Status503ServiceUnavailable, status);
    }
}
