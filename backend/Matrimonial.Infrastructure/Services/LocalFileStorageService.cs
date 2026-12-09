using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.Extensions.Configuration;

namespace Matrimonial.Infrastructure.Services;

/// <summary>
/// Stores uploaded images and Jathagam documents in private server storage outside web root.
/// </summary>
public sealed class LocalFileStorageService : IFileStorageService
{
    private readonly string _rootPath;

    public LocalFileStorageService(IConfiguration configuration)
    {
        var configured = configuration["FILE_STORAGE_PATH"];
        _rootPath = string.IsNullOrWhiteSpace(configured)
            ? Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "App_Data", "uploads"))
            : Path.GetFullPath(configured);

        Directory.CreateDirectory(_rootPath);
    }

    public async Task<(string StoredRelativePath, string ContentType, long FileSizeBytes)> SaveDocumentAsync(
        Guid profileId,
        ProfileDocumentType documentType,
        Stream content,
        string originalFileName,
        string contentType,
        CancellationToken cancellationToken = default)
    {
        var ext = Path.GetExtension(originalFileName).ToLowerInvariant();
        var subFolder = documentType == ProfileDocumentType.Jathagam ? "jathagam" : "photos";
        var relativeDir = Path.Combine(profileId.ToString("N"), subFolder);
        var fullDir = Path.Combine(_rootPath, relativeDir);
        Directory.CreateDirectory(fullDir);

        var fileName = $"{Guid.NewGuid():N}{ext}";
        var relativePath = Path.Combine(relativeDir, fileName);
        var fullPath = GetAbsolutePath(relativePath);

        if (content.CanSeek)
        {
            content.Position = 0;
        }

        await using var fileStream = new FileStream(
            fullPath,
            FileMode.CreateNew,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 81920,
            useAsync: true);

        await content.CopyToAsync(fileStream, cancellationToken);
        var size = fileStream.Length;

        return (relativePath, ResolveSafeContentType(ext, contentType), size);
    }

    public string GetAbsolutePath(string storedRelativePath)
    {
        var combined = Path.GetFullPath(Path.Combine(_rootPath, storedRelativePath));
        if (!combined.StartsWith(_rootPath, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid file storage path.");
        }
        return combined;
    }

    public void DeleteFileIfExists(string storedRelativePath)
    {
        if (string.IsNullOrWhiteSpace(storedRelativePath)) return;
        var fullPath = GetAbsolutePath(storedRelativePath);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
    }

    private static string ResolveSafeContentType(string ext, string fallback) =>
        ext switch
        {
            ".pdf" => "application/pdf",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => string.IsNullOrWhiteSpace(fallback) ? "application/octet-stream" : fallback
        };
}
