using Matrimonial.Domain.Common;
using Matrimonial.Domain.Enums;

namespace Matrimonial.Domain.Entities;

/// <summary>
/// Represents a curated Indian matrimonial profile managed by the administrator.
/// </summary>
public class MatrimonialProfile : BaseEntity
{
    public string ProfileCode { get; set; } = string.Empty;

    // Personal Information
    public string FullName { get; set; } = string.Empty;
    public Gender Gender { get; set; }
    public DateOnly DateOfBirth { get; set; }
    public MaritalStatus MaritalStatus { get; set; } = MaritalStatus.NeverMarried;
    public int? HeightCm { get; set; }
    public string? Complexion { get; set; }

    public string Religion { get; set; } = string.Empty;
    public string? Caste { get; set; }
    public string? SubCaste { get; set; }
    public string? Gothram { get; set; }
    public string? StarNakshatra { get; set; }
    public string MotherTongue { get; set; } = string.Empty;

    public string Education { get; set; } = string.Empty;
    public string Occupation { get; set; } = string.Empty;
    public string? AnnualIncome { get; set; }

    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Country { get; set; } = "India";
    public string? ContactPhone { get; set; }
    public string? AboutMe { get; set; }

    // Parents Details
    public string? FatherName { get; set; }
    public string? FatherOccupation { get; set; }
    public string? MotherName { get; set; }
    public string? MotherOccupation { get; set; }
    public string? FamilyType { get; set; }
    public string? FamilyValues { get; set; }
    public string? NativePlace { get; set; }
    public string? FamilyDetails { get; set; }

    // Siblings Details
    public int BrothersCount { get; set; }
    public int MarriedBrothersCount { get; set; }
    public int SistersCount { get; set; }
    public int MarriedSistersCount { get; set; }
    public string? SiblingsDetails { get; set; }

    // Partner Requirements & Expectations
    public string? PartnerPreferences { get; set; }

    public bool IsPublished { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsArchived { get; set; }

    public ICollection<ProfileDocument> Documents { get; set; } = new List<ProfileDocument>();
    public ICollection<ProfileUpdateLog> UpdateLogs { get; set; } = new List<ProfileUpdateLog>();
}
