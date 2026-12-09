using Matrimonial.Domain.Common;

namespace Matrimonial.Domain.Entities;

/// <summary>
/// Tracks timestamped Active/Deactive status changes and shared information updates for a profile.
/// </summary>
public class ProfileUpdateLog : BaseEntity
{
    public Guid ProfileId { get; set; }
    public bool IsActive { get; set; }
    public string Message { get; set; } = string.Empty;
    public string UpdatedBy { get; set; } = string.Empty;

    public MatrimonialProfile? Profile { get; set; }
}
