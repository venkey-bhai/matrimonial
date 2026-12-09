using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IAiServiceClient
{
    Task<ExtractedBiodataDto> ExtractBiodataAsync(
        UploadFileInput file,
        CancellationToken cancellationToken = default);

    Task<MatchRecommendationsResponseDto> GetMatchesAsync(
        AiMatchRequestDto request,
        CancellationToken cancellationToken = default);
}
