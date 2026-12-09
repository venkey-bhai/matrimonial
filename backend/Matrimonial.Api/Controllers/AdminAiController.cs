using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Matrimonial.Api.Controllers;

public sealed class ExtractBiodataFormRequest
{
    public IFormFile? File { get; set; }
}

[ApiController]
[Route("api/v1/admin/ai")]
[Authorize(Roles = nameof(AppRole.Administrator))]
public sealed class AdminAiController : ControllerBase
{
    private readonly IProfileService _profileService;

    public AdminAiController(IProfileService profileService)
    {
        _profileService = profileService;
    }

    /// <summary>
    /// Extracts structured profile fields from an uploaded PDF, DOCX, or image biodata/Jathagam via the AI service.
    /// </summary>
    [HttpPost("extract-biodata")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(20 * 1024 * 1024)]
    [ProducesResponseType(typeof(ExtractedBiodataDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ExtractedBiodataDto>> ExtractBiodata(
        [FromForm] ExtractBiodataFormRequest form,
        CancellationToken cancellationToken)
    {
        if (form.File is null || form.File.Length <= 0)
        {
            return BadRequest(new { message = "Please select a PDF, DOCX, or image file." });
        }

        await using var stream = form.File.OpenReadStream();
        var input = new UploadFileInput(
            stream,
            form.File.FileName,
            form.File.ContentType,
            form.File.Length);

        var result = await _profileService.ExtractBiodataAsync(input, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Returns AI-ranked compatible match recommendations for a profile.
    /// </summary>
    [HttpGet("matches/{profileId:guid}")]
    [ProducesResponseType(typeof(MatchRecommendationsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MatchRecommendationsResponseDto>> GetMatches(
        Guid profileId,
        [FromQuery] int topK = 5,
        CancellationToken cancellationToken = default)
    {
        var result = await _profileService.GetMatchRecommendationsAsync(
            profileId,
            includeUnpublishedTarget: true,
            topK: topK,
            cancellationToken);

        return result is null ? NotFound() : Ok(result);
    }
}
