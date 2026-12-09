using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IDatabaseStatusService
{
    Task<DatabaseStatusDto> CheckConnectionAsync(CancellationToken cancellationToken = default);
}
