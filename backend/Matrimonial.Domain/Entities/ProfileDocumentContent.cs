namespace Matrimonial.Domain.Entities;

/// <summary>
/// Stores raw document bytes in PostgreSQL so uploaded images and Jathagam files remain available
/// across ephemeral container restarts (such as Render) when local disk files are missing.
/// </summary>
public class ProfileDocumentContent
{
    public Guid DocumentId { get; set; }
    public byte[] Data { get; set; } = [];

    public ProfileDocument? Document { get; set; }
}
