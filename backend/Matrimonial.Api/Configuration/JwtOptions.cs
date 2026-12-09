namespace Matrimonial.Api.Configuration;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Issuer { get; set; } = "MatrimonialApp";
    public string Audience { get; set; } = "MatrimonialAppClients";
    public string Secret { get; set; } = string.Empty;
}
