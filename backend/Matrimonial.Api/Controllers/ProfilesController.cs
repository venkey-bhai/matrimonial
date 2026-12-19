using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace Matrimonial.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
[AllowAnonymous]
public sealed class ProfilesController : ControllerBase
{
    private readonly IProfileService _profileService;

    public ProfilesController(IProfileService profileService)
    {
        _profileService = profileService;
    }

    /// <summary>
    /// Publicly lists published matrimonial profiles with optional filtering and pagination.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResultDto<PublicProfileSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResultDto<PublicProfileSummaryDto>>> GetPublished(
        [FromQuery] string? filterField,
        [FromQuery] string? filterValue,
        [FromQuery] string? search,
        [FromQuery] Gender? gender,
        [FromQuery] string? city,
        [FromQuery] string? religion,
        [FromQuery] string? caste,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var query = new ProfileSearchQueryDto(
            Search: search,
            Gender: gender,
            City: city,
            Religion: religion,
            Caste: caste,
            Page: page,
            PageSize: pageSize,
            FilterField: filterField,
            FilterValue: filterValue);
        var result = await _profileService.GetPublicProfilesAsync(query, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Returns distinct caste values across published active profiles for filtering.
    /// </summary>
    [HttpGet("castes")]
    [ProducesResponseType(typeof(IReadOnlyList<string>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<string>>> GetCastes(
        CancellationToken cancellationToken = default)
    {
        var castes = await _profileService.GetDistinctCastesAsync(includeUnpublished: false, cancellationToken);
        return Ok(castes);
    }

    /// <summary>
    /// Publicly retrieves details of a single published matrimonial profile.
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(PublicProfileDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicProfileDetailDto>> GetById(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var profile = await _profileService.GetPublicProfileByIdAsync(id, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    /// <summary>
    /// Returns AI match recommendations for a published active profile.
    /// </summary>
    [HttpGet("{id:guid}/matches")]
    [ProducesResponseType(typeof(MatchRecommendationsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MatchRecommendationsResponseDto>> GetMatches(
        Guid id,
        [FromQuery] int topK = 5,
        CancellationToken cancellationToken = default)
    {
        var result = await _profileService.GetMatchRecommendationsAsync(
            id,
            includeUnpublishedTarget: false,
            topK: topK,
            cancellationToken);

        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>
    /// Streams an image or Jathagam document belonging to a published profile for inline single-click viewing.
    /// </summary>
    [HttpGet("{profileId:guid}/documents/{documentId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDocument(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var doc = await _profileService.GetPublicDocumentAsync(profileId, documentId, cancellationToken);
        if (doc is null) return NotFound();

        Response.Headers[HeaderNames.ContentDisposition] = $"inline; filename=\"{Uri.EscapeDataString(doc.FileName)}\"";
        if (!string.IsNullOrWhiteSpace(doc.AbsolutePath) && System.IO.File.Exists(doc.AbsolutePath))
        {
            return PhysicalFile(doc.AbsolutePath, doc.ContentType);
        }

        return doc.FileBytes is { Length: > 0 }
            ? File(doc.FileBytes, doc.ContentType)
            : NotFound();
    }
}
