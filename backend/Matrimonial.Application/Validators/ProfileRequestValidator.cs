using Matrimonial.Application.DTOs;

namespace Matrimonial.Application.Validators;

public static class ProfileRequestValidator
{
    private static readonly HashSet<string> AllowedImageExtensions =
        new(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png", ".webp" };

    private static readonly HashSet<string> AllowedJathagamExtensions =
        new(StringComparer.OrdinalIgnoreCase) { ".pdf", ".jpg", ".jpeg", ".png", ".webp" };

    private const long MaxImageBytes = 10 * 1024 * 1024;
    private const long MaxJathagamBytes = 15 * 1024 * 1024;

    public static IReadOnlyList<string> Validate(CreateProfileRequestDto request) =>
        ValidateCore(
            request.FullName,
            request.DateOfBirth,
            request.HeightCm,
            request.Religion,
            request.MotherTongue,
            request.Education,
            request.Occupation,
            request.City,
            request.State,
            request.BrothersCount,
            request.MarriedBrothersCount,
            request.SistersCount,
            request.MarriedSistersCount,
            requireEducationDetails: false);

    public static IReadOnlyList<string> Validate(UpdateProfileRequestDto request) =>
        ValidateCore(
            request.FullName,
            request.DateOfBirth,
            request.HeightCm,
            request.Religion,
            request.MotherTongue,
            request.Education,
            request.Occupation,
            request.City,
            request.State,
            request.BrothersCount,
            request.MarriedBrothersCount,
            request.SistersCount,
            request.MarriedSistersCount,
            requireEducationDetails: true);

    public static IReadOnlyList<string> ValidateFiles(
        IReadOnlyList<UploadFileInput> photos,
        UploadFileInput? jathagam,
        bool jathagamRequired)
    {
        var errors = new List<string>();

        if (jathagamRequired && (jathagam is null || jathagam.Length <= 0))
        {
            errors.Add("Jathagam document is mandatory.");
        }

        if (jathagam is not null && jathagam.Length > 0)
        {
            var ext = Path.GetExtension(jathagam.FileName);
            if (!AllowedJathagamExtensions.Contains(ext))
            {
                errors.Add("Jathagam file must be PDF, JPG, JPEG, PNG, or WEBP.");
            }
            if (jathagam.Length > MaxJathagamBytes)
            {
                errors.Add("Jathagam file size cannot exceed 15 MB.");
            }
        }

        if (photos.Count > 10)
        {
            errors.Add("At most 10 profile images can be uploaded at once.");
        }

        foreach (var photo in photos)
        {
            if (photo.Length <= 0) continue;
            var ext = Path.GetExtension(photo.FileName);
            if (!AllowedImageExtensions.Contains(ext))
            {
                errors.Add($"Image '{photo.FileName}' must be JPG, JPEG, PNG, or WEBP.");
            }
            if (photo.Length > MaxImageBytes)
            {
                errors.Add($"Image '{photo.FileName}' exceeds the 10 MB limit.");
            }
        }

        return errors;
    }

    private static IReadOnlyList<string> ValidateCore(
        string fullName,
        DateOnly dateOfBirth,
        int? heightCm,
        string religion,
        string motherTongue,
        string education,
        string occupation,
        string city,
        string state,
        int brothersCount,
        int marriedBrothersCount,
        int sistersCount,
        int marriedSistersCount,
        bool requireEducationDetails)
    {
        var errors = new List<string>();

        if (string.IsNullOrWhiteSpace(fullName)) errors.Add("Full Name is required.");
        if (string.IsNullOrWhiteSpace(religion)) errors.Add("Religion is required.");
        if (requireEducationDetails)
        {
            if (string.IsNullOrWhiteSpace(motherTongue)) errors.Add("Mother Tongue is required.");
            if (string.IsNullOrWhiteSpace(education)) errors.Add("Education is required.");
            if (string.IsNullOrWhiteSpace(occupation)) errors.Add("Occupation is required.");
        }
        if (string.IsNullOrWhiteSpace(city)) errors.Add("City is required.");
        if (string.IsNullOrWhiteSpace(state)) errors.Add("State is required.");

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var age = CalculateAge(dateOfBirth, today);
        if (age < 18 || age > 90)
        {
            errors.Add("Applicant age must be between 18 and 90 years.");
        }

        if (heightCm is < 100 or > 250)
        {
            errors.Add("Height (cm) must be between 100 and 250.");
        }

        if (brothersCount < 0 || sistersCount < 0 || marriedBrothersCount < 0 || marriedSistersCount < 0)
        {
            errors.Add("Sibling counts cannot be negative.");
        }

        if (marriedBrothersCount > brothersCount)
        {
            errors.Add("Married Brothers cannot exceed total Number of Brothers.");
        }

        if (marriedSistersCount > sistersCount)
        {
            errors.Add("Married Sisters cannot exceed total Number of Sisters.");
        }

        return errors;
    }

    public static int CalculateAge(DateOnly dob, DateOnly today)
    {
        var age = today.Year - dob.Year;
        if (dob > today.AddYears(-age))
        {
            age--;
        }
        return age;
    }
}
