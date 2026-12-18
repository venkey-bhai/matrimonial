using Matrimonial.Application.Interfaces;
using Matrimonial.Infrastructure.Data;
using Matrimonial.Infrastructure.Repositories;
using Matrimonial.Infrastructure.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Matrimonial.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = BuildConnectionString(configuration);

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql =>
            {
                npgsql.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName);
                npgsql.EnableRetryOnFailure(maxRetryCount: 3);
            }));

        services.AddIdentityCore<IdentityUser<Guid>>(options =>
            {
                options.Password.RequireDigit = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireNonAlphanumeric = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireLowercase = true;
                options.User.RequireUniqueEmail = true;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<ApplicationDbContext>();

        services.AddScoped<IMatrimonialProfileRepository, MatrimonialProfileRepository>();
        services.AddScoped<IAppSettingsRepository, AppSettingsRepository>();
        services.AddScoped<IFileStorageService, LocalFileStorageService>();
        services.AddScoped<IDatabaseStatusService, DatabaseStatusService>();
        services.AddScoped<IAuthService, AuthService>();

        var aiServiceUrl = configuration["AI_SERVICE_URL"];
        if (string.IsNullOrWhiteSpace(aiServiceUrl))
        {
            aiServiceUrl = "http://localhost:8000";
        }

        services.AddHttpClient<IAiServiceClient, AiServiceClient>(client =>
        {
            client.BaseAddress = new Uri(aiServiceUrl.TrimEnd('/'));
            client.Timeout = TimeSpan.FromSeconds(120);
        });

        return services;
    }

    public static string BuildConnectionString(IConfiguration configuration)
    {
        var explicitConnection = configuration.GetConnectionString("DefaultConnection");
        if (!string.IsNullOrWhiteSpace(explicitConnection))
        {
            return explicitConnection;
        }

        var host = configuration["DATABASE_HOST"] ?? "localhost";
        var port = configuration["DATABASE_PORT"] ?? "5432";
        var database = configuration["DATABASE_NAME"] ?? "matrimonial_db";
        var username = configuration["DATABASE_USER"] ?? "postgres";
        var password = configuration["DATABASE_PASSWORD"] ?? string.Empty;

        return $"Host={host};Port={port};Database={database};Username={username};Password={password}";
    }
}
