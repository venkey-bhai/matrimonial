namespace Matrimonial.Domain.Entities;

/// <summary>
/// Persisted application settings including matrimonial address, contact details,
/// editable About page sections, and the global delete-button enablement flag.
/// </summary>
public class AppSetting
{
    public static readonly Guid SingletonId = new("11111111-1111-1111-1111-111111111111");

    public Guid Id { get; set; } = SingletonId;
    public string MatrimonialName { get; set; } = "MatrimonialApp";
    public string SupportEmail { get; set; } = "support@matrimonialapp.example";
    public string ContactPhone { get; set; } = string.Empty;
    public string OfficeHours { get; set; } = "Monday - Saturday, 10:00 AM - 6:00 PM IST";
    public string AddressLine1 { get; set; } = "India (Placeholder Contact Details)";
    public string AddressLine2 { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string Country { get; set; } = "India";
    public string SupportNotice { get; set; } =
        "Direct inquiry submission forms will be enabled in a future stage once backend communication endpoints are implemented.";
    public string AboutSectionsJson { get; set; } = "[]";
    public bool EnableDeleteButtons { get; set; } = true;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
