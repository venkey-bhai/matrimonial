using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;

namespace Matrimonial.Infrastructure.Services;

public sealed class AiServiceClient : IAiServiceClient
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly HttpClient _httpClient;

    public AiServiceClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<ExtractedBiodataDto> ExtractBiodataAsync(
        UploadFileInput file,
        CancellationToken cancellationToken = default)
    {
        if (file.Content.CanSeek)
        {
            file.Content.Position = 0;
        }

        using var form = new MultipartFormDataContent();
        using var streamContent = new StreamContent(file.Content);
        streamContent.Headers.ContentType = new MediaTypeHeaderValue(
            string.IsNullOrWhiteSpace(file.ContentType)
                ? "application/octet-stream"
                : file.ContentType);

        form.Add(streamContent, "file", Path.GetFileName(file.FileName));

        HttpResponseMessage response;
        try
        {
            response = await _httpClient.PostAsync(
                "/api/v1/extract-biodata",
                form,
                cancellationToken);
        }
        catch (HttpRequestException ex)
        {
            throw new InvalidOperationException(
                $"AI service is not reachable at {_httpClient.BaseAddress}. Start uvicorn on port 8000.",
                ex);
        }

        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<ExtractedBiodataDto>(
            JsonOptions,
            cancellationToken);

        return result ?? throw new InvalidOperationException("AI service returned an empty extraction response.");
    }

    public async Task<MatchRecommendationsResponseDto> GetMatchesAsync(
        AiMatchRequestDto request,
        CancellationToken cancellationToken = default)
    {
        HttpResponseMessage response;
        try
        {
            response = await _httpClient.PostAsJsonAsync(
                "/api/v1/match",
                request,
                JsonOptions,
                cancellationToken);
        }
        catch (HttpRequestException ex)
        {
            throw new InvalidOperationException(
                $"AI service is not reachable at {_httpClient.BaseAddress}. Start uvicorn on port 8000.",
                ex);
        }

        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<MatchRecommendationsResponseDto>(
            JsonOptions,
            cancellationToken);

        return result ?? throw new InvalidOperationException("AI service returned an empty matchmaking response.");
    }
}
