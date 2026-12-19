using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Interfaces;

public interface IProfileService
{
    Task<PagedResultDto<PublicProfileSummaryDto>> GetPublicProfilesAsync(
        ProfileSearchQueryDto query,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<string>> GetDistinctCastesAsync(
        bool includeUnpublished,
        CancellationToken cancellationToken = default);

    Task<PublicProfileDetailDto?> GetPublicProfileByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<PagedResultDto<AdminProfileDto>> GetAdminProfilesAsync(
        int page,
        int pageSize,
        string? filterField = null,
        string? filterValue = null,
        Matrimonial.Domain.Enums.Gender? gender = null,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> GetAdminProfileByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto> CreateProfileAsync(
        CreateProfileRequestDto request,
        IReadOnlyList<UploadFileInput> photos,
        UploadFileInput jathagam,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> UploadDocumentsAsync(
        Guid profileId,
        IReadOnlyList<UploadFileInput> photos,
        UploadFileInput? jathagam,
        CancellationToken cancellationToken = default);

    Task<DocumentDownloadDto?> GetPublicDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default);

    Task<DocumentDownloadDto?> GetAdminDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> DeleteDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> UpdateProfileAsync(
        Guid id,
        UpdateProfileRequestDto request,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> SetPublishStatusAsync(
        Guid id,
        bool isPublished,
        CancellationToken cancellationToken = default);

    Task<AdminProfileDto?> UpdateStatusAndShareNoteAsync(
        Guid id,
        AddProfileStatusUpdateRequestDto request,
        string updatedBy,
        CancellationToken cancellationToken = default);

    Task<bool> DeleteProfileAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<DashboardStatsDto> GetDashboardStatsAsync(
        CancellationToken cancellationToken = default);

    Task<ExtractedBiodataDto> ExtractBiodataAsync(
        UploadFileInput file,
        CancellationToken cancellationToken = default);

    Task<MatchRecommendationsResponseDto?> GetMatchRecommendationsAsync(
        Guid profileId,
        bool includeUnpublishedTarget,
        int topK,
        CancellationToken cancellationToken = default);
}
