using Matrimonial.Application.DTOs;
using Matrimonial.Domain.Entities;

namespace Matrimonial.Application.Interfaces;

public interface IMatrimonialProfileRepository
{
    Task<(IReadOnlyList<MatrimonialProfile> Items, int TotalCount)> GetPublishedAsync(
        ProfileSearchQueryDto query,
        CancellationToken cancellationToken = default);

    Task<MatrimonialProfile?> GetPublishedByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<MatrimonialProfile> Items, int TotalCount)> GetAllForAdminAsync(
        int page,
        int pageSize,
        string? filterField = null,
        string? filterValue = null,
        Matrimonial.Domain.Enums.Gender? gender = null,
        CancellationToken cancellationToken = default);

    Task<MatrimonialProfile?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<DashboardStatsDto> GetDashboardStatsAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<string>> GetDistinctCastesAsync(
        bool includeUnpublished,
        CancellationToken cancellationToken = default);

    Task<MatrimonialProfile> AddAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default);

    Task UpdateAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default);

    Task DeleteAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default);

    Task<int> GetNextSequenceNumberAsync(
        CancellationToken cancellationToken = default);

    Task<ProfileDocument?> GetDocumentAsync(
        Guid profileId,
        Guid documentId,
        bool requirePublishedProfile,
        CancellationToken cancellationToken = default);

    Task AddDocumentsAsync(
        IEnumerable<ProfileDocument> documents,
        CancellationToken cancellationToken = default);

    Task DeleteDocumentAsync(
        ProfileDocument document,
        CancellationToken cancellationToken = default);

    Task AddUpdateLogAsync(
        ProfileUpdateLog log,
        CancellationToken cancellationToken = default);
}
