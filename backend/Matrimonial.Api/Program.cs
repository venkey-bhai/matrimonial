using Matrimonial.Api.Extensions;
using Matrimonial.Api.Middleware;
using Matrimonial.Application;
using Matrimonial.Infrastructure;
using Matrimonial.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Configuration.AddDotEnvIfPresent();
builder.Configuration.AddEnvironmentVariables();

builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApiServices(builder.Configuration);

var app = builder.Build();

await DatabaseInitializer.TryInitializeAsync(app.Services, app.Configuration, app.Logger);

app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "MatrimonialApp API v1");
    });
}

app.UseHttpsRedirection();
app.UseCors(ServiceCollectionExtensions.DefaultCorsPolicyName);
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
