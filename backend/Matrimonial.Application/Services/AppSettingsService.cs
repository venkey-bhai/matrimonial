using System.Text.Json;
using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Entities;

namespace Matrimonial.Application.Services;

public sealed class AppSettingsService : IAppSettingsService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private static readonly IReadOnlyList<AboutSectionItemDto> DefaultAboutSections =
    [
        new(
            Id: "our-mission",
            Title: "Our Mission",
            Content: "MatrimonialApp is built to make verified matrimonial profile discovery accessible to families at zero cost. The initial release offers open public discovery managed by a single trusted administrator, removing registration friction and commercial paywalls."
        ),
        new(
            Id: "technology-security",
            Title: "Technology & Security",
            Content: "Powered by ASP.NET Core 8, PostgreSQL, Next.js, Expo React Native, and Python FastAPI, the platform is architected with strict data privacy so uploaded documents remain protected while public profile discovery stays fast and reliable."
        )
    ];

    private readonly IAppSettingsRepository _repository;

    public AppSettingsService(IAppSettingsRepository repository)
    {
        _repository = repository;
    }

    public async Task<AppSettingsDto> GetSettingsAsync(CancellationToken cancellationToken = default)
    {
        var entity = await _repository.GetAsync(cancellationToken);
        if (entity is null)
        {
            entity = CreateDefaultEntity();
            entity = await _repository.UpsertAsync(entity, cancellationToken);
        }

        return MapToDto(entity);
    }

    public async Task<AppSettingsDto> UpdateSettingsAsync(
        UpdateAppSettingsRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var existing = await _repository.GetAsync(cancellationToken) ?? CreateDefaultEntity();

        existing.MatrimonialName = string.IsNullOrWhiteSpace(request.MatrimonialName)
            ? "MatrimonialApp"
            : request.MatrimonialName.Trim();
        existing.SupportEmail = request.SupportEmail?.Trim() ?? string.Empty;
        existing.ContactPhone = request.ContactPhone?.Trim() ?? string.Empty;
        existing.OfficeHours = request.OfficeHours?.Trim() ?? string.Empty;
        existing.AddressLine1 = request.AddressLine1?.Trim() ?? string.Empty;
        existing.AddressLine2 = request.AddressLine2?.Trim() ?? string.Empty;
        existing.City = request.City?.Trim() ?? string.Empty;
        existing.State = request.State?.Trim() ?? string.Empty;
        existing.PostalCode = request.PostalCode?.Trim() ?? string.Empty;
        existing.Country = string.IsNullOrWhiteSpace(request.Country)
            ? "India"
            : request.Country.Trim();
        existing.SupportNotice = request.SupportNotice?.Trim() ?? string.Empty;

        var sanitizedSections = (request.AboutSections ?? [])
            .Where(s => !string.IsNullOrWhiteSpace(s.Title) || !string.IsNullOrWhiteSpace(s.Content))
            .Select(s => new AboutSectionItemDto(
                Id: string.IsNullOrWhiteSpace(s.Id) ? Guid.NewGuid().ToString("N") : s.Id.Trim(),
                Title: s.Title.Trim(),
                Content: s.Content.Trim()))
            .ToList();

        existing.AboutSectionsJson = JsonSerializer.Serialize(sanitizedSections, JsonOptions);
        existing.EnableDeleteButtons = request.EnableDeleteButtons;
        existing.UpdatedAtUtc = DateTime.UtcNow;

        var saved = await _repository.UpsertAsync(existing, cancellationToken);
        return MapToDto(saved);
    }

    public static AppSetting CreateDefaultEntity() =>
        new()
        {
            Id = AppSetting.SingletonId,
            AboutSectionsJson = JsonSerializer.Serialize(DefaultAboutSections, JsonOptions),
            EnableDeleteButtons = true,
            UpdatedAtUtc = DateTime.UtcNow
        };

    private static AppSettingsDto MapToDto(AppSetting entity)
    {
        IReadOnlyList<AboutSectionItemDto> sections;
        try
        {
            sections = JsonSerializer.Deserialize<List<AboutSectionItemDto>>(
                entity.AboutSectionsJson,
                JsonOptions) ?? [];
        }
        catch
        {
            sections = DefaultAboutSections;
        }

        return new AppSettingsDto(
            MatrimonialName: entity.MatrimonialName,
            SupportEmail: entity.SupportEmail,
            ContactPhone: entity.ContactPhone,
            OfficeHours: entity.OfficeHours,
            AddressLine1: entity.AddressLine1,
            AddressLine2: entity.AddressLine2,
            City: entity.City,
            State: entity.State,
            PostalCode: entity.PostalCode,
            Country: entity.Country,
            SupportNotice: entity.SupportNotice,
            AboutSections: sections,
            EnableDeleteButtons: entity.EnableDeleteButtons,
            UpdatedAtUtc: entity.UpdatedAtUtc
        );
    }
}
