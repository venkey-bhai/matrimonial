using Matrimonial.Application.Interfaces;
using Matrimonial.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace Matrimonial.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IHealthService, HealthService>();
        services.AddScoped<IProfileService, ProfileService>();
        services.AddScoped<IAppSettingsService, AppSettingsService>();
        return services;
    }
}
