namespace Matrimonial.Application.DTOs;

public sealed record AboutSectionItemDto(
    string Id,
    string Title,
    string Content
);

public sealed record AppSettingsDto(
    string MatrimonialName,
    string SupportEmail,
    string ContactPhone,
    string OfficeHours,
    string AddressLine1,
    string AddressLine2,
    string City,
    string State,
    string PostalCode,
    string Country,
    string SupportNotice,
    IReadOnlyList<AboutSectionItemDto> AboutSections,
    bool EnableDeleteButtons,
    DateTime UpdatedAtUtc
);

public sealed record UpdateAppSettingsRequestDto(
    string MatrimonialName,
    string SupportEmail,
    string? ContactPhone,
    string OfficeHours,
    string AddressLine1,
    string? AddressLine2,
    string? City,
    string? State,
    string? PostalCode,
    string Country,
    string? SupportNotice,
    IReadOnlyList<AboutSectionItemDto> AboutSections,
    bool EnableDeleteButtons
);
