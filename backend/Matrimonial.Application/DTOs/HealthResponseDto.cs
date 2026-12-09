namespace Matrimonial.Application.DTOs;

/// <summary>
/// Response model for the backend health check endpoint.
/// </summary>
public sealed record HealthResponseDto(
    string Status,
    string Application
);
