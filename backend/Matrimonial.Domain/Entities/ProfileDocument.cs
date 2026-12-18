using Matrimonial.Domain.Common;
using Matrimonial.Domain.Enums;

namespace Matrimonial.Domain.Entities;

/// <summary>
/// Represents an uploaded profile image or mandatory Jathagam (horoscope) document stored in private storage.
/// </summary>
public class ProfileDocument : BaseEntity
{
    public Guid ProfileId { get; set; }
    public ProfileDocumentType DocumentType { get; set; }
    public string OriginalFileName { get; set; } = string.Empty;
    public string StoredRelativePath { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }

    public MatrimonialProfile? Profile { get; set; }
    public ProfileDocumentContent? Content { get; set; }
}
