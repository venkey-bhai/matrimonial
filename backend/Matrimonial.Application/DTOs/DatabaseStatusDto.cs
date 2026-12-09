namespace Matrimonial.Application.DTOs;

public sealed record DatabaseStatusDto(
    string Database,
    bool Connected,
    string Message
);
