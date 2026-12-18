using System.Text;
using System.Text.Json.Serialization;
using Matrimonial.Api.Configuration;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

namespace Matrimonial.Api.Extensions;

public static class ServiceCollectionExtensions
{
    public const string DefaultCorsPolicyName = "MatrimonialCorsPolicy";

    public static IServiceCollection AddApiServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddControllers()
            .AddJsonOptions(options =>
            {
                options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
            });
        services.AddEndpointsApiExplorer();
        services.AddHealthChecks();

        services.Configure<CorsOptions>(configuration.GetSection(CorsOptions.SectionName));
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));

        services.AddExplicitCors(configuration);
        services.AddJwtAuthenticationFoundation(configuration);
        services.AddSwaggerDocumentation();

        new IdentityBuilder(typeof(IdentityUser<Guid>), typeof(IdentityRole<Guid>), services)
            .AddDefaultTokenProviders();

        return services;
    }

    private static IServiceCollection AddExplicitCors(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var rawOrigins = configuration["CORS_ALLOWED_ORIGINS"];
        var configuredOrigins = configuration
            .GetSection($"{CorsOptions.SectionName}:AllowedOrigins")
            .Get<string[]>() ?? [];

        var origins = !string.IsNullOrWhiteSpace(rawOrigins)
            ? rawOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            : configuredOrigins;

        if (origins.Length == 0)
        {
<<<<<<< HEAD
            origins = ["https://matrimonial-rouge.vercel.app","http://localhost:3000", "http://localhost:8081"];
=======
            origins = ["http://localhost:3000", "http://localhost:8081","https://matrimonial-rouge.vercel.app"];
>>>>>>> f1f84d7 (Fix CORS origin matching)
        }

        var isDevelopment = string.Equals(
            configuration["ASPNETCORE_ENVIRONMENT"],
            "Development",
            StringComparison.OrdinalIgnoreCase);

        services.AddCors(options =>
        {
            options.AddPolicy(DefaultCorsPolicyName, policy =>
            {
                policy.SetIsOriginAllowed(origin =>
                    {
                        if (origins.Contains(origin, StringComparer.OrdinalIgnoreCase))
                        {
                            return true;
                        }

                        if (!isDevelopment || !Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                        {
                            return false;
                        }

                        var isLocalDevPort = uri.Port is 3000 or 8081 or 8082;
                        if (!isLocalDevPort)
                        {
                            return false;
                        }

                        return uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                            || uri.Host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase)
                            || uri.Host.StartsWith("192.168.", StringComparison.OrdinalIgnoreCase)
                            || uri.Host.StartsWith("10.", StringComparison.OrdinalIgnoreCase);
                    })
                    .AllowAnyHeader()
                    .AllowAnyMethod();
            });
        });

        return services;
    }

    private static IServiceCollection AddJwtAuthenticationFoundation(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var jwtSecret = configuration["JWT_SECRET"] ?? configuration["Jwt:Secret"];
        var issuer = configuration["JWT_ISSUER"] ?? configuration["Jwt:Issuer"] ?? "MatrimonialApp";
        var audience = configuration["JWT_AUDIENCE"] ?? configuration["Jwt:Audience"] ?? "MatrimonialAppClients";

        var authBuilder = services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        });

        if (!string.IsNullOrWhiteSpace(jwtSecret))
        {
            var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
            authBuilder.AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = issuer,
                    ValidAudience = audience,
                    IssuerSigningKey = signingKey
                };
            });
        }
        else
        {
            authBuilder.AddJwtBearer();
        }

        services.AddAuthorization();
        return services;
    }

    private static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "MatrimonialApp API",
                Version = "v1",
                Description = "ASP.NET Core 8 Web API for the Indian Matrimonial Management and Matchmaking Platform."
            });

            var bearerScheme = new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Description = "Enter JWT Bearer token (without 'Bearer ' prefix).",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = JwtBearerDefaults.AuthenticationScheme
                }
            };

            options.AddSecurityDefinition(JwtBearerDefaults.AuthenticationScheme, bearerScheme);
            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                { bearerScheme, [] }
            });
        });

        return services;
    }
}
