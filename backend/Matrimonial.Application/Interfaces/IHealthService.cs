using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IHealthService
{
    HealthResponseDto GetHealthStatus();
}
