using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Entities;
using Matrimonial.Domain.Enums;
using Matrimonial.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Matrimonial.Infrastructure.Repositories;

public sealed class MatrimonialProfileRepository : IMatrimonialProfileRepository
{
    private readonly ApplicationDbContext _dbContext;

    public MatrimonialProfileRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<(IReadOnlyList<MatrimonialProfile> Items, int TotalCount)> GetPublishedAsync(
        ProfileSearchQueryDto query,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = _dbContext.MatrimonialProfiles
            .AsNoTracking()
            .Include(p => p.Documents)
            .Where(p => p.IsPublished && p.IsActive && !p.IsArchived);

        if (query.Gender.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.Gender == query.Gender.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.City))
        {
            var cityTerm = $"%{query.City.Trim()}%";
            baseQuery = baseQuery.Where(p => EF.Functions.ILike(p.City, cityTerm));
        }

        if (!string.IsNullOrWhiteSpace(query.Religion))
        {
            var religionTerm = $"%{query.Religion.Trim()}%";
            baseQuery = baseQuery.Where(p => EF.Functions.ILike(p.Religion, religionTerm));
        }

        if (!string.IsNullOrWhiteSpace(query.Caste))
        {
            var casteTerm = query.Caste.Trim();
            baseQuery = baseQuery.Where(p => p.Caste != null && EF.Functions.ILike(p.Caste, casteTerm));
        }

        baseQuery = ApplyFieldFilter(baseQuery, query.FilterField, query.FilterValue);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = $"%{query.Search.Trim()}%";
            baseQuery = baseQuery.Where(p =>
                EF.Functions.ILike(p.FullName, term) ||
                EF.Functions.ILike(p.ProfileCode, term) ||
                EF.Functions.ILike(p.Education, term) ||
                EF.Functions.ILike(p.Occupation, term) ||
                EF.Functions.ILike(p.City, term) ||
                EF.Functions.ILike(p.State, term) ||
                (p.Caste != null && EF.Functions.ILike(p.Caste, term)));
        }

        var total = await baseQuery.CountAsync(cancellationToken);
        var items = await baseQuery
            .OrderByDescending(p => p.CreatedAtUtc)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public Task<MatrimonialProfile?> GetPublishedByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default) =>
        _dbContext.MatrimonialProfiles
            .AsNoTracking()
            .Include(p => p.Documents)
            .FirstOrDefaultAsync(
                p => p.Id == id && p.IsPublished && p.IsActive && !p.IsArchived,
                cancellationToken);

    public async Task<(IReadOnlyList<MatrimonialProfile> Items, int TotalCount)> GetAllForAdminAsync(
        int page,
        int pageSize,
        string? filterField = null,
        string? filterValue = null,
        Gender? gender = null,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = _dbContext.MatrimonialProfiles
            .AsNoTracking()
            .AsSplitQuery()
            .Include(p => p.Documents)
            .Include(p => p.UpdateLogs)
            .AsQueryable();

        if (gender.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.Gender == gender.Value);
        }

        baseQuery = ApplyFieldFilter(baseQuery, filterField, filterValue);

        var total = await baseQuery.CountAsync(cancellationToken);
        var items = await baseQuery
            .OrderByDescending(p => p.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    private static IQueryable<MatrimonialProfile> ApplyFieldFilter(
        IQueryable<MatrimonialProfile> query,
        string? filterField,
        string? filterValue)
    {
        if (string.IsNullOrWhiteSpace(filterValue))
        {
            return query;
        }

        var term = filterValue.Trim().ToLowerInvariant();
        var normalizedField = string.IsNullOrWhiteSpace(filterField)
            ? "name"
            : filterField
                .Trim()
                .Replace(" ", string.Empty)
                .Replace("_", string.Empty)
                .Replace("-", string.Empty)
                .ToLowerInvariant();

        switch (normalizedField)
        {
            case "name":
                return query.Where(p => p.FullName.ToLower().Contains(term));

            case "fathername":
                return query.Where(p =>
                    p.FatherName != null && p.FatherName.ToLower().Contains(term));

            case "mothername":
                return query.Where(p =>
                    p.MotherName != null && p.MotherName.ToLower().Contains(term));

            case "occupation":
                return query.Where(p => p.Occupation.ToLower().Contains(term));

            case "location":
                return query.Where(p =>
                    p.City.ToLower().Contains(term) ||
                    p.State.ToLower().Contains(term) ||
                    p.Country.ToLower().Contains(term));

            case "caste":
                return query.Where(p =>
                    (p.Caste != null && p.Caste.ToLower().Contains(term)) ||
                    (p.SubCaste != null && p.SubCaste.ToLower().Contains(term)));

            case "education":
                return query.Where(p => p.Education.ToLower().Contains(term));

            case "profilecode":
                return query.Where(p => p.ProfileCode.ToLower().Contains(term));

            default:
                return query;
        }
    }

    public Task<MatrimonialProfile?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default) =>
        _dbContext.MatrimonialProfiles
            .AsSplitQuery()
            .Include(p => p.Documents)
            .Include(p => p.UpdateLogs)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

    public async Task<DashboardStatsDto> GetDashboardStatsAsync(
        CancellationToken cancellationToken = default)
    {
        var total = await _dbContext.MatrimonialProfiles.CountAsync(cancellationToken);
        var published = await _dbContext.MatrimonialProfiles
            .CountAsync(p => p.IsPublished && p.IsActive && !p.IsArchived, cancellationToken);
        var archived = await _dbContext.MatrimonialProfiles
            .CountAsync(p => p.IsArchived, cancellationToken);
        var drafts = total - published - archived;

        return new DashboardStatsDto(
            TotalProfiles: total,
            PublishedProfiles: published,
            DraftProfiles: Math.Max(0, drafts),
            ArchivedProfiles: archived);
    }

    public async Task<IReadOnlyList<string>> GetDistinctCastesAsync(
        bool includeUnpublished,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.MatrimonialProfiles
            .AsNoTracking()
            .Where(p => !p.IsArchived && p.Caste != null && p.Caste.Trim() != "");

        if (!includeUnpublished)
        {
            query = query.Where(p => p.IsPublished && p.IsActive);
        }

        var raw = await query
            .Select(p => p.Caste!.Trim())
            .Distinct()
            .ToListAsync(cancellationToken);

        return raw
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(c => c, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    public async Task<MatrimonialProfile> AddAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default)
    {
        _dbContext.MatrimonialProfiles.Add(profile);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return profile;
    }

    public async Task UpdateAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default)
    {
        _dbContext.MatrimonialProfiles.Update(profile);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(
        MatrimonialProfile profile,
        CancellationToken cancellationToken = default)
    {
        _dbContext.MatrimonialProfiles.Remove(profile);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<int> GetNextSequenceNumberAsync(
        CancellationToken cancellationToken = default)
    {
        var count = await _dbContext.MatrimonialProfiles.CountAsync(cancellationToken);
        return count + 1;
    }

    public Task<ProfileDocument?> GetDocumentAsync(
        Guid profileId,
        Guid documentId,
        bool requirePublishedProfile,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.ProfileDocuments
            .AsNoTracking()
            .Include(d => d.Profile)
            .Include(d => d.Content)
            .Where(d => d.Id == documentId && d.ProfileId == profileId);

        if (requirePublishedProfile)
        {
            query = query.Where(d =>
                d.Profile != null &&
                d.Profile.IsPublished &&
                d.Profile.IsActive &&
                !d.Profile.IsArchived);
        }

        return query.FirstOrDefaultAsync(cancellationToken);
    }

    public async Task AddDocumentsAsync(
        IEnumerable<ProfileDocument> documents,
        CancellationToken cancellationToken = default)
    {
        _dbContext.ProfileDocuments.AddRange(documents);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteDocumentAsync(
        ProfileDocument document,
        CancellationToken cancellationToken = default)
    {
        _dbContext.ProfileDocuments.Remove(document);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task AddUpdateLogAsync(
        ProfileUpdateLog log,
        CancellationToken cancellationToken = default)
    {
        _dbContext.ProfileUpdateLogs.Add(log);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }
}
