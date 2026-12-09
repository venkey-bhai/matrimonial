using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;

namespace Matrimonial.Application.Services;

public sealed class HealthService : IHealthService
{
    public HealthResponseDto GetHealthStatus() =>
        new(Status: "healthy", Application: "MatrimonialApp");
}
