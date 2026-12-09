using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Matrimonial.Infrastructure.Services;

public sealed class DatabaseStatusService : IDatabaseStatusService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IConfiguration _configuration;

    public DatabaseStatusService(
        ApplicationDbContext dbContext,
        IConfiguration configuration)
    {
        _dbContext = dbContext;
        _configuration = configuration;
    }

    public async Task<DatabaseStatusDto> CheckConnectionAsync(
        CancellationToken cancellationToken = default)
    {
        var databaseName = _configuration["DATABASE_NAME"] ?? "matrimonial_db";
        var password = _configuration["DATABASE_PASSWORD"];
        var explicitConn = _configuration.GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(explicitConn) && string.IsNullOrWhiteSpace(password))
        {
            return new DatabaseStatusDto(
                Database: databaseName,
                Connected: false,
                Message: "DATABASE_PASSWORD is empty. Open MatrimonialApp/.env, set DATABASE_PASSWORD, and restart the API.");
        }

        try
        {
            await _dbContext.Database.OpenConnectionAsync(cancellationToken);
            await _dbContext.Database.CloseConnectionAsync();

            return new DatabaseStatusDto(
                Database: databaseName,
                Connected: true,
                Message: "PostgreSQL connection succeeded.");
        }
        catch (Exception ex)
        {
            return new DatabaseStatusDto(
                Database: databaseName,
                Connected: false,
                Message: $"PostgreSQL connection failed: {ex.Message}");
        }
    }
}
