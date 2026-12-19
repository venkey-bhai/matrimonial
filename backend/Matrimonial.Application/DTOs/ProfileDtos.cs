using Matrimonial.Domain.Enums;

namespace Matrimonial.Application.DTOs;

public sealed record ProfileDocumentDto(
    Guid Id,
    ProfileDocumentType DocumentType,
    string FileName,
    string ContentType,
    long FileSizeBytes
);

public sealed record ProfileUpdateLogDto(
    Guid Id,
    bool IsActive,
    string Message,
    string UpdatedBy,
    DateTime CreatedAtUtc
);

public sealed record AddProfileStatusUpdateRequestDto(
    bool IsActive,
    string? Message
);

public sealed record UploadFileInput(
    Stream Content,
    string FileName,
    string ContentType,
    long Length
);

public sealed record DocumentDownloadDto(
    string? AbsolutePath,
    byte[]? FileBytes,
    string ContentType,
    string FileName
);

public sealed record PublicProfileSummaryDto(
    Guid Id,
    string ProfileCode,
    string DisplayName,
    Gender Gender,
    int Age,
    MaritalStatus MaritalStatus,
    string Religion,
    string? Caste,
    string MotherTongue,
    string Education,
    string Occupation,
    string City,
    string State,
    bool IsActive,
    IReadOnlyList<ProfileDocumentDto> Photos,
    ProfileDocumentDto? Jathagam
);

public sealed record PublicProfileDetailDto(
    Guid Id,
    string ProfileCode,
    string DisplayName,
    Gender Gender,
    int Age,
    MaritalStatus MaritalStatus,
    int? HeightCm,
    string? Complexion,
    string Religion,
    string? Caste,
    string? SubCaste,
    string? Gothram,
    string? StarNakshatra,
    string MotherTongue,
    string Education,
    string Occupation,
    string City,
    string State,
    string Country,
    string? AboutMe,
    string? FatherName,
    string? FatherOccupation,
    string? MotherName,
    string? MotherOccupation,
    string? FamilyType,
    string? FamilyValues,
    string? NativePlace,
    string? FamilyDetails,
    int BrothersCount,
    int MarriedBrothersCount,
    int SistersCount,
    int MarriedSistersCount,
    string? SiblingsDetails,
    string? PartnerPreferences,
    bool IsActive,
    IReadOnlyList<ProfileDocumentDto> Photos,
    ProfileDocumentDto? Jathagam
);

public sealed record AdminProfileDto(
    Guid Id,
    string ProfileCode,
    string FullName,
    Gender Gender,
    DateOnly DateOfBirth,
    int Age,
    MaritalStatus MaritalStatus,
    int? HeightCm,
    string? Complexion,
    string Religion,
    string? Caste,
    string? SubCaste,
    string? Gothram,
    string? StarNakshatra,
    string MotherTongue,
    string Education,
    string Occupation,
    string? AnnualIncome,
    string City,
    string State,
    string Country,
    string? ContactPhone,
    string? AboutMe,
    string? FatherName,
    string? FatherOccupation,
    string? MotherName,
    string? MotherOccupation,
    string? FamilyType,
    string? FamilyValues,
    string? NativePlace,
    string? FamilyDetails,
    int BrothersCount,
    int MarriedBrothersCount,
    int SistersCount,
    int MarriedSistersCount,
    string? SiblingsDetails,
    string? PartnerPreferences,
    bool IsPublished,
    bool IsActive,
    bool IsArchived,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    IReadOnlyList<ProfileDocumentDto> Photos,
    ProfileDocumentDto? Jathagam,
    IReadOnlyList<ProfileUpdateLogDto> UpdateLogs
);

public sealed record CreateProfileRequestDto(
    string FullName,
    Gender Gender,
    DateOnly DateOfBirth,
    MaritalStatus MaritalStatus,
    int? HeightCm,
    string? Complexion,
    string Religion,
    string? Caste,
    string? SubCaste,
    string? Gothram,
    string? StarNakshatra,
    string MotherTongue,
    string Education,
    string Occupation,
    string? AnnualIncome,
    string City,
    string State,
    string Country,
    string? ContactPhone,
    string? AboutMe,
    string? FatherName,
    string? FatherOccupation,
    string? MotherName,
    string? MotherOccupation,
    string? FamilyType,
    string? FamilyValues,
    string? NativePlace,
    string? FamilyDetails,
    int BrothersCount,
    int MarriedBrothersCount,
    int SistersCount,
    int MarriedSistersCount,
    string? SiblingsDetails,
    string? PartnerPreferences,
    bool IsPublished
);

public sealed record UpdateProfileRequestDto(
    string FullName,
    Gender Gender,
    DateOnly DateOfBirth,
    MaritalStatus MaritalStatus,
    int? HeightCm,
    string? Complexion,
    string Religion,
    string? Caste,
    string? SubCaste,
    string? Gothram,
    string? StarNakshatra,
    string MotherTongue,
    string Education,
    string Occupation,
    string? AnnualIncome,
    string City,
    string State,
    string Country,
    string? ContactPhone,
    string? AboutMe,
    string? FatherName,
    string? FatherOccupation,
    string? MotherName,
    string? MotherOccupation,
    string? FamilyType,
    string? FamilyValues,
    string? NativePlace,
    string? FamilyDetails,
    int BrothersCount,
    int MarriedBrothersCount,
    int SistersCount,
    int MarriedSistersCount,
    string? SiblingsDetails,
    string? PartnerPreferences,
    bool IsPublished,
    bool IsArchived
);

public sealed record ProfileSearchQueryDto(
    string? Search = null,
    Gender? Gender = null,
    string? City = null,
    string? Religion = null,
    string? Caste = null,
    int Page = 1,
    int PageSize = 12,
    string? FilterField = null,
    string? FilterValue = null
);

public sealed record PagedResultDto<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize
);

public sealed record DashboardStatsDto(
    int TotalProfiles,
    int PublishedProfiles,
    int DraftProfiles,
    int ArchivedProfiles
);
