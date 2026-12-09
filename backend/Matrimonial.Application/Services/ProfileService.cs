using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Application.Validators;
using Matrimonial.Domain.Entities;
using Matrimonial.Domain.Enums;

namespace Matrimonial.Application.Services;

public sealed class ProfileService : IProfileService
{
    private readonly IMatrimonialProfileRepository _repository;
    private readonly IFileStorageService _fileStorage;
    private readonly IAiServiceClient _aiServiceClient;

    public ProfileService(
        IMatrimonialProfileRepository repository,
        IFileStorageService fileStorage,
        IAiServiceClient aiServiceClient)
    {
        _repository = repository;
        _fileStorage = fileStorage;
        _aiServiceClient = aiServiceClient;
    }

    public async Task<PagedResultDto<PublicProfileSummaryDto>> GetPublicProfilesAsync(
        ProfileSearchQueryDto query,
        CancellationToken cancellationToken = default)
    {
        var normalized = query with
        {
            Page = Math.Max(1, query.Page),
            PageSize = Math.Clamp(query.PageSize, 1, 50)
        };

        var (items, total) = await _repository.GetPublishedAsync(normalized, cancellationToken);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var dtos = items.Select(p =>
        {
            var (photos, jathagam) = MapDocuments(p.Documents);
            return new PublicProfileSummaryDto(
                Id: p.Id,
                ProfileCode: p.ProfileCode,
                DisplayName: FormatInitials(p.FullName),
                Gender: p.Gender,
                Age: ProfileRequestValidator.CalculateAge(p.DateOfBirth, today),
                MaritalStatus: p.MaritalStatus,
                Religion: p.Religion,
                Caste: p.Caste,
                MotherTongue: p.MotherTongue,
                Education: p.Education,
                Occupation: p.Occupation,
                City: p.City,
                State: p.State,
                IsActive: p.IsActive,
                Photos: photos,
                Jathagam: jathagam
            );
        }).ToList();

        return new PagedResultDto<PublicProfileSummaryDto>(dtos, total, normalized.Page, normalized.PageSize);
    }

    public Task<IReadOnlyList<string>> GetDistinctCastesAsync(
        bool includeUnpublished,
        CancellationToken cancellationToken = default) =>
        _repository.GetDistinctCastesAsync(includeUnpublished, cancellationToken);

    public async Task<PublicProfileDetailDto?> GetPublicProfileByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetPublishedByIdAsync(id, cancellationToken);
        if (profile is null) return null;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (photos, jathagam) = MapDocuments(profile.Documents);

        return new PublicProfileDetailDto(
            Id: profile.Id,
            ProfileCode: profile.ProfileCode,
            DisplayName: FormatInitials(profile.FullName),
            Gender: profile.Gender,
            Age: ProfileRequestValidator.CalculateAge(profile.DateOfBirth, today),
            MaritalStatus: profile.MaritalStatus,
            HeightCm: profile.HeightCm,
            Complexion: profile.Complexion,
            Religion: profile.Religion,
            Caste: profile.Caste,
            SubCaste: profile.SubCaste,
            Gothram: profile.Gothram,
            StarNakshatra: profile.StarNakshatra,
            MotherTongue: profile.MotherTongue,
            Education: profile.Education,
            Occupation: profile.Occupation,
            City: profile.City,
            State: profile.State,
            Country: profile.Country,
            AboutMe: profile.AboutMe,
            FatherName: profile.FatherName,
            FatherOccupation: profile.FatherOccupation,
            MotherName: profile.MotherName,
            MotherOccupation: profile.MotherOccupation,
            FamilyType: profile.FamilyType,
            FamilyValues: profile.FamilyValues,
            NativePlace: profile.NativePlace,
            FamilyDetails: profile.FamilyDetails,
            BrothersCount: profile.BrothersCount,
            MarriedBrothersCount: profile.MarriedBrothersCount,
            SistersCount: profile.SistersCount,
            MarriedSistersCount: profile.MarriedSistersCount,
            SiblingsDetails: profile.SiblingsDetails,
            PartnerPreferences: profile.PartnerPreferences,
            IsActive: profile.IsActive,
            Photos: photos,
            Jathagam: jathagam
        );
    }

    public async Task<PagedResultDto<AdminProfileDto>> GetAdminProfilesAsync(
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);
        var (items, total) = await _repository.GetAllForAdminAsync(safePage, safeSize, cancellationToken);
        var dtos = items.Select(MapToAdminDto).ToList();
        return new PagedResultDto<AdminProfileDto>(dtos, total, safePage, safeSize);
    }

    public async Task<AdminProfileDto?> GetAdminProfileByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(id, cancellationToken);
        return profile is null ? null : MapToAdminDto(profile);
    }

    public async Task<AdminProfileDto> CreateProfileAsync(
        CreateProfileRequestDto request,
        IReadOnlyList<UploadFileInput> photos,
        UploadFileInput jathagam,
        CancellationToken cancellationToken = default)
    {
        var seq = await _repository.GetNextSequenceNumberAsync(cancellationToken);
        var profileId = Guid.NewGuid();
        var savedPaths = new List<string>();

        try
        {
            var docs = new List<ProfileDocument>();

            var jathagamSaved = await _fileStorage.SaveDocumentAsync(
                profileId,
                ProfileDocumentType.Jathagam,
                jathagam.Content,
                jathagam.FileName,
                jathagam.ContentType,
                cancellationToken);
            savedPaths.Add(jathagamSaved.StoredRelativePath);

            docs.Add(new ProfileDocument
            {
                Id = Guid.NewGuid(),
                ProfileId = profileId,
                DocumentType = ProfileDocumentType.Jathagam,
                OriginalFileName = Path.GetFileName(jathagam.FileName),
                StoredRelativePath = jathagamSaved.StoredRelativePath,
                ContentType = jathagamSaved.ContentType,
                FileSizeBytes = jathagamSaved.FileSizeBytes,
                CreatedAtUtc = DateTime.UtcNow
            });

            foreach (var photo in photos.Where(f => f.Length > 0))
            {
                var photoSaved = await _fileStorage.SaveDocumentAsync(
                    profileId,
                    ProfileDocumentType.ProfilePhoto,
                    photo.Content,
                    photo.FileName,
                    photo.ContentType,
                    cancellationToken);
                savedPaths.Add(photoSaved.StoredRelativePath);

                docs.Add(new ProfileDocument
                {
                    Id = Guid.NewGuid(),
                    ProfileId = profileId,
                    DocumentType = ProfileDocumentType.ProfilePhoto,
                    OriginalFileName = Path.GetFileName(photo.FileName),
                    StoredRelativePath = photoSaved.StoredRelativePath,
                    ContentType = photoSaved.ContentType,
                    FileSizeBytes = photoSaved.FileSizeBytes,
                    CreatedAtUtc = DateTime.UtcNow
                });
            }

            var profile = new MatrimonialProfile
            {
                Id = profileId,
                ProfileCode = $"MAT-{1000 + seq}",
                FullName = request.FullName.Trim(),
                Gender = request.Gender,
                DateOfBirth = request.DateOfBirth,
                MaritalStatus = request.MaritalStatus,
                HeightCm = request.HeightCm,
                Complexion = TrimOrNull(request.Complexion),
                Religion = request.Religion.Trim(),
                Caste = TrimOrNull(request.Caste),
                SubCaste = TrimOrNull(request.SubCaste),
                Gothram = TrimOrNull(request.Gothram),
                StarNakshatra = TrimOrNull(request.StarNakshatra),
                MotherTongue = request.MotherTongue.Trim(),
                Education = request.Education.Trim(),
                Occupation = request.Occupation.Trim(),
                AnnualIncome = TrimOrNull(request.AnnualIncome),
                City = request.City.Trim(),
                State = request.State.Trim(),
                Country = string.IsNullOrWhiteSpace(request.Country) ? "India" : request.Country.Trim(),
                ContactPhone = TrimOrNull(request.ContactPhone),
                AboutMe = TrimOrNull(request.AboutMe),
                FatherName = TrimOrNull(request.FatherName),
                FatherOccupation = TrimOrNull(request.FatherOccupation),
                MotherName = TrimOrNull(request.MotherName),
                MotherOccupation = TrimOrNull(request.MotherOccupation),
                FamilyType = TrimOrNull(request.FamilyType),
                FamilyValues = TrimOrNull(request.FamilyValues),
                NativePlace = TrimOrNull(request.NativePlace),
                FamilyDetails = TrimOrNull(request.FamilyDetails),
                BrothersCount = request.BrothersCount,
                MarriedBrothersCount = request.MarriedBrothersCount,
                SistersCount = request.SistersCount,
                MarriedSistersCount = request.MarriedSistersCount,
                SiblingsDetails = TrimOrNull(request.SiblingsDetails),
                PartnerPreferences = TrimOrNull(request.PartnerPreferences),
                IsPublished = request.IsPublished,
                IsActive = true,
                IsArchived = false,
                CreatedAtUtc = DateTime.UtcNow,
                Documents = docs
            };

            var created = await _repository.AddAsync(profile, cancellationToken);
            return MapToAdminDto(created);
        }
        catch
        {
            foreach (var relPath in savedPaths)
            {
                _fileStorage.DeleteFileIfExists(relPath);
            }
            throw;
        }
    }

    public async Task<AdminProfileDto?> UploadDocumentsAsync(
        Guid profileId,
        IReadOnlyList<UploadFileInput> photos,
        UploadFileInput? jathagam,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(profileId, cancellationToken);
        if (profile is null) return null;

        var newDocuments = new List<ProfileDocument>();

        if (jathagam is not null && jathagam.Length > 0)
        {
            var existingJathagams = profile.Documents
                .Where(d => d.DocumentType == ProfileDocumentType.Jathagam)
                .ToList();

            foreach (var oldDoc in existingJathagams)
            {
                _fileStorage.DeleteFileIfExists(oldDoc.StoredRelativePath);
                await _repository.DeleteDocumentAsync(oldDoc, cancellationToken);
            }

            var saved = await _fileStorage.SaveDocumentAsync(
                profile.Id,
                ProfileDocumentType.Jathagam,
                jathagam.Content,
                jathagam.FileName,
                jathagam.ContentType,
                cancellationToken);

            newDocuments.Add(new ProfileDocument
            {
                Id = Guid.NewGuid(),
                ProfileId = profile.Id,
                DocumentType = ProfileDocumentType.Jathagam,
                OriginalFileName = Path.GetFileName(jathagam.FileName),
                StoredRelativePath = saved.StoredRelativePath,
                ContentType = saved.ContentType,
                FileSizeBytes = saved.FileSizeBytes,
                CreatedAtUtc = DateTime.UtcNow
            });
        }

        foreach (var photo in photos.Where(f => f.Length > 0))
        {
            var saved = await _fileStorage.SaveDocumentAsync(
                profile.Id,
                ProfileDocumentType.ProfilePhoto,
                photo.Content,
                photo.FileName,
                photo.ContentType,
                cancellationToken);

            newDocuments.Add(new ProfileDocument
            {
                Id = Guid.NewGuid(),
                ProfileId = profile.Id,
                DocumentType = ProfileDocumentType.ProfilePhoto,
                OriginalFileName = Path.GetFileName(photo.FileName),
                StoredRelativePath = saved.StoredRelativePath,
                ContentType = saved.ContentType,
                FileSizeBytes = saved.FileSizeBytes,
                CreatedAtUtc = DateTime.UtcNow
            });
        }

        if (newDocuments.Count > 0)
        {
            await _repository.AddDocumentsAsync(newDocuments, cancellationToken);
        }

        var refreshed = await _repository.GetByIdAsync(profile.Id, cancellationToken);
        return refreshed is null ? null : MapToAdminDto(refreshed);
    }

    public async Task<DocumentDownloadDto?> GetPublicDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var doc = await _repository.GetDocumentAsync(
            profileId,
            documentId,
            requirePublishedProfile: true,
            cancellationToken);

        return ToDownloadDto(doc);
    }

    public async Task<DocumentDownloadDto?> GetAdminDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var doc = await _repository.GetDocumentAsync(
            profileId,
            documentId,
            requirePublishedProfile: false,
            cancellationToken);

        return ToDownloadDto(doc);
    }

    public async Task<AdminProfileDto?> DeleteDocumentAsync(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var doc = await _repository.GetDocumentAsync(
            profileId,
            documentId,
            requirePublishedProfile: false,
            cancellationToken);

        if (doc is null) return null;

        _fileStorage.DeleteFileIfExists(doc.StoredRelativePath);
        await _repository.DeleteDocumentAsync(doc, cancellationToken);

        var refreshed = await _repository.GetByIdAsync(profileId, cancellationToken);
        return refreshed is null ? null : MapToAdminDto(refreshed);
    }

    public async Task<AdminProfileDto?> UpdateProfileAsync(
        Guid id,
        UpdateProfileRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(id, cancellationToken);
        if (profile is null) return null;

        profile.FullName = request.FullName.Trim();
        profile.Gender = request.Gender;
        profile.DateOfBirth = request.DateOfBirth;
        profile.MaritalStatus = request.MaritalStatus;
        profile.HeightCm = request.HeightCm;
        profile.Complexion = TrimOrNull(request.Complexion);
        profile.Religion = request.Religion.Trim();
        profile.Caste = TrimOrNull(request.Caste);
        profile.SubCaste = TrimOrNull(request.SubCaste);
        profile.Gothram = TrimOrNull(request.Gothram);
        profile.StarNakshatra = TrimOrNull(request.StarNakshatra);
        profile.MotherTongue = request.MotherTongue.Trim();
        profile.Education = request.Education.Trim();
        profile.Occupation = request.Occupation.Trim();
        profile.AnnualIncome = TrimOrNull(request.AnnualIncome);
        profile.City = request.City.Trim();
        profile.State = request.State.Trim();
        profile.Country = string.IsNullOrWhiteSpace(request.Country) ? "India" : request.Country.Trim();
        profile.ContactPhone = TrimOrNull(request.ContactPhone);
        profile.AboutMe = TrimOrNull(request.AboutMe);
        profile.FatherName = TrimOrNull(request.FatherName);
        profile.FatherOccupation = TrimOrNull(request.FatherOccupation);
        profile.MotherName = TrimOrNull(request.MotherName);
        profile.MotherOccupation = TrimOrNull(request.MotherOccupation);
        profile.FamilyType = TrimOrNull(request.FamilyType);
        profile.FamilyValues = TrimOrNull(request.FamilyValues);
        profile.NativePlace = TrimOrNull(request.NativePlace);
        profile.FamilyDetails = TrimOrNull(request.FamilyDetails);
        profile.BrothersCount = request.BrothersCount;
        profile.MarriedBrothersCount = request.MarriedBrothersCount;
        profile.SistersCount = request.SistersCount;
        profile.MarriedSistersCount = request.MarriedSistersCount;
        profile.SiblingsDetails = TrimOrNull(request.SiblingsDetails);
        profile.PartnerPreferences = TrimOrNull(request.PartnerPreferences);
        profile.IsPublished = request.IsPublished;
        profile.IsArchived = request.IsArchived;
        profile.UpdatedAtUtc = DateTime.UtcNow;

        await _repository.UpdateAsync(profile, cancellationToken);
        return MapToAdminDto(profile);
    }

    public async Task<AdminProfileDto?> SetPublishStatusAsync(
        Guid id,
        bool isPublished,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(id, cancellationToken);
        if (profile is null) return null;

        profile.IsPublished = isPublished;
        profile.UpdatedAtUtc = DateTime.UtcNow;
        await _repository.UpdateAsync(profile, cancellationToken);
        return MapToAdminDto(profile);
    }

    public async Task<AdminProfileDto?> UpdateStatusAndShareNoteAsync(
        Guid id,
        AddProfileStatusUpdateRequestDto request,
        string updatedBy,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(id, cancellationToken);
        if (profile is null) return null;

        var nowUtc = DateTime.UtcNow;
        profile.IsActive = request.IsActive;
        profile.UpdatedAtUtc = nowUtc;

        var modeLabel = request.IsActive ? "Active" : "Deactive";
        var noteText = string.IsNullOrWhiteSpace(request.Message)
            ? $"Profile status set to {modeLabel}."
            : request.Message.Trim();

        var log = new ProfileUpdateLog
        {
            Id = Guid.NewGuid(),
            ProfileId = profile.Id,
            IsActive = request.IsActive,
            Message = noteText,
            UpdatedBy = string.IsNullOrWhiteSpace(updatedBy) ? "Administrator" : updatedBy.Trim(),
            CreatedAtUtc = nowUtc
        };

        await _repository.UpdateAsync(profile, cancellationToken);
        await _repository.AddUpdateLogAsync(log, cancellationToken);

        var refreshed = await _repository.GetByIdAsync(id, cancellationToken);
        return refreshed is null ? null : MapToAdminDto(refreshed);
    }

    public async Task<bool> DeleteProfileAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var profile = await _repository.GetByIdAsync(id, cancellationToken);
        if (profile is null) return false;

        foreach (var doc in profile.Documents.ToList())
        {
            _fileStorage.DeleteFileIfExists(doc.StoredRelativePath);
        }

        await _repository.DeleteAsync(profile, cancellationToken);
        return true;
    }

    public Task<DashboardStatsDto> GetDashboardStatsAsync(
        CancellationToken cancellationToken = default) =>
        _repository.GetDashboardStatsAsync(cancellationToken);

    public Task<ExtractedBiodataDto> ExtractBiodataAsync(
        UploadFileInput file,
        CancellationToken cancellationToken = default) =>
        _aiServiceClient.ExtractBiodataAsync(file, cancellationToken);

    public async Task<MatchRecommendationsResponseDto?> GetMatchRecommendationsAsync(
        Guid profileId,
        bool includeUnpublishedTarget,
        int topK,
        CancellationToken cancellationToken = default)
    {
        var target = includeUnpublishedTarget
            ? await _repository.GetByIdAsync(profileId, cancellationToken)
            : await _repository.GetPublishedByIdAsync(profileId, cancellationToken);

        if (target is null) return null;

        var (candidates, _) = await _repository.GetPublishedAsync(
            new ProfileSearchQueryDto(Page: 1, PageSize: 100),
            cancellationToken);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var targetInput = ToMatchInput(target, today, useInitialsOnly: !includeUnpublishedTarget);
        var candidateInputs = candidates
            .Where(c => c.Id != target.Id)
            .Select(c => ToMatchInput(c, today, useInitialsOnly: !includeUnpublishedTarget))
            .ToList();

        return await _aiServiceClient.GetMatchesAsync(
            new AiMatchRequestDto(targetInput, candidateInputs, Math.Clamp(topK, 1, 20)),
            cancellationToken);
    }

    private static MatchProfileInputDto ToMatchInput(
        MatrimonialProfile p,
        DateOnly today,
        bool useInitialsOnly) =>
        new(
            Id: p.Id.ToString(),
            ProfileCode: p.ProfileCode,
            DisplayName: useInitialsOnly ? FormatInitials(p.FullName) : p.FullName,
            Gender: p.Gender.ToString(),
            Age: ProfileRequestValidator.CalculateAge(p.DateOfBirth, today),
            MaritalStatus: p.MaritalStatus.ToString(),
            Religion: p.Religion,
            Caste: p.Caste,
            MotherTongue: p.MotherTongue,
            Education: p.Education,
            Occupation: p.Occupation,
            City: p.City,
            State: p.State,
            PartnerPreferences: p.PartnerPreferences,
            AboutMe: p.AboutMe
        );

    private DocumentDownloadDto? ToDownloadDto(ProfileDocument? doc)
    {
        if (doc is null) return null;
        var absPath = _fileStorage.GetAbsolutePath(doc.StoredRelativePath);
        if (!File.Exists(absPath)) return null;
        return new DocumentDownloadDto(absPath, doc.ContentType, doc.OriginalFileName);
    }

    private static (IReadOnlyList<ProfileDocumentDto> Photos, ProfileDocumentDto? Jathagam) MapDocuments(
        ICollection<ProfileDocument> documents)
    {
        var photos = documents
            .Where(d => d.DocumentType == ProfileDocumentType.ProfilePhoto)
            .OrderBy(d => d.CreatedAtUtc)
            .Select(d => new ProfileDocumentDto(
                d.Id,
                d.DocumentType,
                d.OriginalFileName,
                d.ContentType,
                d.FileSizeBytes))
            .ToList();

        var jathagamEntity = documents
            .Where(d => d.DocumentType == ProfileDocumentType.Jathagam)
            .OrderByDescending(d => d.CreatedAtUtc)
            .FirstOrDefault();

        var jathagam = jathagamEntity is null
            ? null
            : new ProfileDocumentDto(
                jathagamEntity.Id,
                jathagamEntity.DocumentType,
                jathagamEntity.OriginalFileName,
                jathagamEntity.ContentType,
                jathagamEntity.FileSizeBytes);

        return (photos, jathagam);
    }

    private static AdminProfileDto MapToAdminDto(MatrimonialProfile profile)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (photos, jathagam) = MapDocuments(profile.Documents);
        var logs = profile.UpdateLogs
            .OrderByDescending(l => l.CreatedAtUtc)
            .Select(l => new ProfileUpdateLogDto(
                l.Id,
                l.IsActive,
                l.Message,
                l.UpdatedBy,
                l.CreatedAtUtc))
            .ToList();

        return new AdminProfileDto(
            Id: profile.Id,
            ProfileCode: profile.ProfileCode,
            FullName: profile.FullName,
            Gender: profile.Gender,
            DateOfBirth: profile.DateOfBirth,
            Age: ProfileRequestValidator.CalculateAge(profile.DateOfBirth, today),
            MaritalStatus: profile.MaritalStatus,
            HeightCm: profile.HeightCm,
            Complexion: profile.Complexion,
            Religion: profile.Religion,
            Caste: profile.Caste,
            SubCaste: profile.SubCaste,
            Gothram: profile.Gothram,
            StarNakshatra: profile.StarNakshatra,
            MotherTongue: profile.MotherTongue,
            Education: profile.Education,
            Occupation: profile.Occupation,
            AnnualIncome: profile.AnnualIncome,
            City: profile.City,
            State: profile.State,
            Country: profile.Country,
            ContactPhone: profile.ContactPhone,
            AboutMe: profile.AboutMe,
            FatherName: profile.FatherName,
            FatherOccupation: profile.FatherOccupation,
            MotherName: profile.MotherName,
            MotherOccupation: profile.MotherOccupation,
            FamilyType: profile.FamilyType,
            FamilyValues: profile.FamilyValues,
            NativePlace: profile.NativePlace,
            FamilyDetails: profile.FamilyDetails,
            BrothersCount: profile.BrothersCount,
            MarriedBrothersCount: profile.MarriedBrothersCount,
            SistersCount: profile.SistersCount,
            MarriedSistersCount: profile.MarriedSistersCount,
            SiblingsDetails: profile.SiblingsDetails,
            PartnerPreferences: profile.PartnerPreferences,
            IsPublished: profile.IsPublished,
            IsActive: profile.IsActive,
            IsArchived: profile.IsArchived,
            CreatedAtUtc: profile.CreatedAtUtc,
            UpdatedAtUtc: profile.UpdatedAtUtc,
            Photos: photos,
            Jathagam: jathagam,
            UpdateLogs: logs
        );
    }

    private static string? TrimOrNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string FormatInitials(string fullName)
    {
        var parts = fullName
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Length == 0) return "M.P.";
        return string.Join(".", parts.Select(p => char.ToUpperInvariant(p[0]))) + ".";
    }
}
