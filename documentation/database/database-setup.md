# Database Setup Guide (`matrimonial_db`)

## 1. Engine & Provider

- **Database Engine:** PostgreSQL
- **Target Database Name:** `matrimonial_db`
- **ORM Provider:** Entity Framework Core 8 with `Npgsql.EntityFrameworkCore.PostgreSQL` (8.0.11)

## 2. Database Creation

Connect to PostgreSQL using `psql` (or pgAdmin) as a superuser and create the database:

```powershell
# Using PostgreSQL 18 default Windows path if psql is not in PATH
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432 -c "CREATE DATABASE matrimonial_db;"
```

Verify the database exists:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432 -l
```

## 3. Environment-Based Connection Configuration

Do **not** hardcode passwords in `appsettings.json`. Set environment variables in `MatrimonialApp/.env` (or in your PowerShell session):

```ini
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=matrimonial_db
DATABASE_USER=postgres
DATABASE_PASSWORD=<your-local-postgres-password>
```

`Matrimonial.Infrastructure.DependencyInjection.BuildConnectionString` constructs:

```text
Host=<DATABASE_HOST>;Port=<DATABASE_PORT>;Database=<DATABASE_NAME>;Username=<DATABASE_USER>;Password=<DATABASE_PASSWORD>
```

You may also supply `ConnectionStrings__DefaultConnection` as an environment variable if you need SSL or pooling overrides.

## 4. Entity Framework Core Migration Commands

Run from `MatrimonialApp/backend/` with your database environment variables set:

```powershell
# Verify EF Core tools
dotnet ef --version

# (Stage 2+) Create a migration once domain entities are added
dotnet ef migrations add InitialIdentityFoundation `
  --project Matrimonial.Infrastructure `
  --startup-project Matrimonial.Api

# Apply pending migrations to matrimonial_db
dotnet ef database update `
  --project Matrimonial.Infrastructure `
  --startup-project Matrimonial.Api
```

> **Note:** In Stage 1, `ApplicationDbContext` sets up ASP.NET Core Identity (`IdentityDbContext<IdentityUser<Guid>, IdentityRole<Guid>, Guid>`). Business tables are intentionally deferred to Stage 2+.

## 5. Database Connectivity Verification

1. Confirm PostgreSQL service is running:
   ```powershell
   Get-Service -Name "*postgres*"
   ```
2. Confirm port `5432` is listening:
   ```powershell
   Test-NetConnection -ComputerName localhost -Port 5432
   ```
3. Verify `psql` login using your local credentials:
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -d matrimonial_db -c "SELECT version();"
   ```
