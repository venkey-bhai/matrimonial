using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace Matrimonial.Api.Middleware;

/// <summary>
/// Catches unhandled exceptions, logs structured details, and returns a safe ProblemDetails payload.
/// </summary>
public sealed class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IHostEnvironment _environment;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IHostEnvironment environment)
    {
        _next = next;
        _logger = logger;
        _environment = environment;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            var traceId = context.TraceIdentifier;
            _logger.LogError(
                ex,
                "Unhandled exception processing {Method} {Path}. TraceId: {TraceId}",
                context.Request.Method,
                context.Request.Path,
                traceId);

            context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
            context.Response.ContentType = "application/problem+json";

            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "An unexpected error occurred.",
                Detail = _environment.IsDevelopment() ? ex.Message : "Please contact support with the trace ID.",
                Instance = context.Request.Path
            };
            problem.Extensions["traceId"] = traceId;

            await context.Response.WriteAsync(JsonSerializer.Serialize(problem));
        }
    }
}
