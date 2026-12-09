using Matrimonial.Domain.Enums;

namespace Matrimonial.Application.Interfaces;

public interface IFileStorageService
{
    Task<(string StoredRelativePath, string ContentType, long FileSizeBytes)> SaveDocumentAsync(
        Guid profileId,
        ProfileDocumentType documentType,
        Stream content,
        string originalFileName,
        string contentType,
        CancellationToken cancellationToken = default);

    string GetAbsolutePath(string storedRelativePath);

    void DeleteFileIfExists(string storedRelativePath);
}
