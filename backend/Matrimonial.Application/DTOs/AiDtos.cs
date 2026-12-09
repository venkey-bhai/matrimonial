namespace Matrimonial.Application.DTOs;

public sealed record ExtractedBiodataDto(
    string? FullName,
    string? Gender,
    string? DateOfBirth,
    string? MaritalStatus,
    int? HeightCm,
    string? Complexion,
    string? Religion,
    string? Caste,
    string? SubCaste,
    string? Gothram,
    string? StarNakshatra,
    string? MotherTongue,
    string? Education,
    string? Occupation,
    string? AnnualIncome,
    string? City,
    string? State,
    string? ContactPhone,
    string? AboutMe,
    string? FatherName,
    string? FatherOccupation,
    string? MotherName,
    string? MotherOccupation,
    string? FamilyType,
    string? FamilyValues,
    string? NativePlace,
    int? BrothersCount,
    int? MarriedBrothersCount,
    int? SistersCount,
    int? MarriedSistersCount,
    string? SiblingsDetails,
    string? PartnerPreferences,
    string RawText,
    IReadOnlyList<string> Warnings
);

public sealed record MatchProfileInputDto(
    string Id,
    string ProfileCode,
    string DisplayName,
    string Gender,
    int Age,
    string MaritalStatus,
    string Religion,
    string? Caste,
    string MotherTongue,
    string Education,
    string Occupation,
    string City,
    string State,
    string? PartnerPreferences,
    string? AboutMe
);

public sealed record AiMatchRequestDto(
    MatchProfileInputDto Target,
    IReadOnlyList<MatchProfileInputDto> Candidates,
    int TopK = 5
);

public sealed record MatchRecommendationDto(
    string CandidateId,
    string ProfileCode,
    string DisplayName,
    string Gender,
    int Age,
    string City,
    string State,
    string Religion,
    string MotherTongue,
    string Education,
    string Occupation,
    int CompatibilityScore,
    IReadOnlyList<string> MatchReasons
);

public sealed record MatchRecommendationsResponseDto(
    string TargetProfileCode,
    IReadOnlyList<MatchRecommendationDto> Recommendations
);
