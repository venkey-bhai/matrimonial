using System.Security.Claims;
using Matrimonial.Application.DTOs;
using Matrimonial.Application.Interfaces;
using Matrimonial.Application.Validators;
using Matrimonial.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace Matrimonial.Api.Controllers;

public sealed class CreateProfileFormRequest
{
    public string FullName { get; set; } = string.Empty;
    public Gender Gender { get; set; }
    public DateOnly DateOfBirth { get; set; }
    public MaritalStatus MaritalStatus { get; set; } = MaritalStatus.NeverMarried;
    public int? HeightCm { get; set; }
    public string? Complexion { get; set; }
    public string Religion { get; set; } = string.Empty;
    public string? Caste { get; set; }
    public string? SubCaste { get; set; }
    public string? Gothram { get; set; }
    public string? StarNakshatra { get; set; }
    public string MotherTongue { get; set; } = string.Empty;
    public string Education { get; set; } = string.Empty;
    public string Occupation { get; set; } = string.Empty;
    public string? AnnualIncome { get; set; }
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Country { get; set; } = "India";
    public string? ContactPhone { get; set; }
    public string? AboutMe { get; set; }
    public string? FatherName { get; set; }
    public string? FatherOccupation { get; set; }
    public string? MotherName { get; set; }
    public string? MotherOccupation { get; set; }
    public string? FamilyType { get; set; }
    public string? FamilyValues { get; set; }
    public string? NativePlace { get; set; }
    public string? FamilyDetails { get; set; }
    public int BrothersCount { get; set; }
    public int MarriedBrothersCount { get; set; }
    public int SistersCount { get; set; }
    public int MarriedSistersCount { get; set; }
    public string? SiblingsDetails { get; set; }
    public string? PartnerPreferences { get; set; }
    public bool IsPublished { get; set; }

    public IFormFile? JathagamFile { get; set; }
    public List<IFormFile> PhotoFiles { get; set; } = [];
}

public sealed class UploadProfileDocumentsFormRequest
{
    public IFormFile? JathagamFile { get; set; }
    public List<IFormFile> PhotoFiles { get; set; } = [];
}

[ApiController]
[Route("api/v1/admin/profiles")]
[Authorize(Roles = nameof(AppRole.Administrator))]
public sealed class AdminProfilesController : ControllerBase
{
    private readonly IProfileService _profileService;
    private readonly IAppSettingsService _settingsService;

    public AdminProfilesController(
        IProfileService profileService,
        IAppSettingsService settingsService)
    {
        _profileService = profileService;
        _settingsService = settingsService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResultDto<AdminProfileDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResultDto<AdminProfileDto>>> GetAll(
        [FromQuery] string? filterField,
        [FromQuery] string? filterValue,
        [FromQuery] Gender? gender,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _profileService.GetAdminProfilesAsync(
            page,
            pageSize,
            filterField,
            filterValue,
            gender,
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> GetById(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var profile = await _profileService.GetAdminProfileByIdAsync(id, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpGet("~/api/v1/admin/dashboard/stats")]
    [ProducesResponseType(typeof(DashboardStatsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<DashboardStatsDto>> GetStats(
        CancellationToken cancellationToken = default)
    {
        var stats = await _profileService.GetDashboardStatsAsync(cancellationToken);
        return Ok(stats);
    }

    [HttpGet("castes")]
    [ProducesResponseType(typeof(IReadOnlyList<string>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<string>>> GetCastes(
        CancellationToken cancellationToken = default)
    {
        var castes = await _profileService.GetDistinctCastesAsync(includeUnpublished: true, cancellationToken);
        return Ok(castes);
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(40 * 1024 * 1024)]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AdminProfileDto>> Create(
        [FromForm] CreateProfileFormRequest form,
        CancellationToken cancellationToken = default)
    {
        var dto = new CreateProfileRequestDto(
            FullName: form.FullName,
            Gender: form.Gender,
            DateOfBirth: form.DateOfBirth,
            MaritalStatus: form.MaritalStatus,
            HeightCm: form.HeightCm,
            Complexion: form.Complexion,
            Religion: form.Religion,
            Caste: form.Caste,
            SubCaste: form.SubCaste,
            Gothram: form.Gothram,
            StarNakshatra: form.StarNakshatra,
            MotherTongue: form.MotherTongue,
            Education: form.Education,
            Occupation: form.Occupation,
            AnnualIncome: form.AnnualIncome,
            City: form.City,
            State: form.State,
            Country: form.Country,
            ContactPhone: form.ContactPhone,
            AboutMe: form.AboutMe,
            FatherName: form.FatherName,
            FatherOccupation: form.FatherOccupation,
            MotherName: form.MotherName,
            MotherOccupation: form.MotherOccupation,
            FamilyType: form.FamilyType,
            FamilyValues: form.FamilyValues,
            NativePlace: form.NativePlace,
            FamilyDetails: form.FamilyDetails,
            BrothersCount: form.BrothersCount,
            MarriedBrothersCount: form.MarriedBrothersCount,
            SistersCount: form.SistersCount,
            MarriedSistersCount: form.MarriedSistersCount,
            SiblingsDetails: form.SiblingsDetails,
            PartnerPreferences: form.PartnerPreferences,
            IsPublished: form.IsPublished);

        var errors = ProfileRequestValidator.Validate(dto).ToList();

        var photos = new List<UploadFileInput>();
        var openedStreams = new List<Stream>();

        try
        {
            UploadFileInput? jathagam = null;
            if (form.JathagamFile is not null)
            {
                var jStream = form.JathagamFile.OpenReadStream();
                openedStreams.Add(jStream);
                jathagam = new UploadFileInput(
                    jStream,
                    form.JathagamFile.FileName,
                    form.JathagamFile.ContentType,
                    form.JathagamFile.Length);
            }

            foreach (var file in form.PhotoFiles)
            {
                var pStream = file.OpenReadStream();
                openedStreams.Add(pStream);
                photos.Add(new UploadFileInput(
                    pStream,
                    file.FileName,
                    file.ContentType,
                    file.Length));
            }

            errors.AddRange(ProfileRequestValidator.ValidateFiles(photos, jathagam, jathagamRequired: true));
            if (errors.Count > 0 || jathagam is null)
            {
                return BadRequest(new { errors });
            }

            var created = await _profileService.CreateProfileAsync(dto, photos, jathagam, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }
        finally
        {
            foreach (var stream in openedStreams)
            {
                await stream.DisposeAsync();
            }
        }
    }

    [HttpPost("{id:guid}/documents")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(40 * 1024 * 1024)]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> UploadDocuments(
        Guid id,
        [FromForm] UploadProfileDocumentsFormRequest form,
        CancellationToken cancellationToken = default)
    {
        var photos = new List<UploadFileInput>();
        var openedStreams = new List<Stream>();

        try
        {
            UploadFileInput? jathagam = null;
            if (form.JathagamFile is not null)
            {
                var jStream = form.JathagamFile.OpenReadStream();
                openedStreams.Add(jStream);
                jathagam = new UploadFileInput(
                    jStream,
                    form.JathagamFile.FileName,
                    form.JathagamFile.ContentType,
                    form.JathagamFile.Length);
            }

            foreach (var file in form.PhotoFiles)
            {
                var pStream = file.OpenReadStream();
                openedStreams.Add(pStream);
                photos.Add(new UploadFileInput(
                    pStream,
                    file.FileName,
                    file.ContentType,
                    file.Length));
            }

            if (jathagam is null && photos.Count == 0)
            {
                return BadRequest(new { errors = new[] { "Select at least one image or Jathagam file to upload." } });
            }

            var errors = ProfileRequestValidator.ValidateFiles(photos, jathagam, jathagamRequired: false);
            if (errors.Count > 0)
            {
                return BadRequest(new { errors });
            }

            var updated = await _profileService.UploadDocumentsAsync(id, photos, jathagam, cancellationToken);
            return updated is null ? NotFound() : Ok(updated);
        }
        finally
        {
            foreach (var stream in openedStreams)
            {
                await stream.DisposeAsync();
            }
        }
    }

    [HttpGet("{profileId:guid}/documents/{documentId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAdminDocument(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var doc = await _profileService.GetAdminDocumentAsync(profileId, documentId, cancellationToken);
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

    [HttpDelete("{profileId:guid}/documents/{documentId:guid}")]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> DeleteDocument(
        Guid profileId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        var settings = await _settingsService.GetSettingsAsync(cancellationToken);
        if (!settings.EnableDeleteButtons)
        {
            return BadRequest(new { message = "Delete buttons are disabled in Settings." });
        }

        var updated = await _profileService.DeleteDocumentAsync(profileId, documentId, cancellationToken);
        return updated is null ? NotFound() : Ok(updated);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> Update(
        Guid id,
        [FromBody] UpdateProfileRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var errors = ProfileRequestValidator.Validate(request);
        if (errors.Count > 0)
        {
            return BadRequest(new { errors });
        }

        var updated = await _profileService.UpdateProfileAsync(id, request, cancellationToken);
        return updated is null ? NotFound() : Ok(updated);
    }

    [HttpPatch("{id:guid}/publish")]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> SetPublishStatus(
        Guid id,
        [FromQuery] bool published = true,
        CancellationToken cancellationToken = default)
    {
        var updated = await _profileService.SetPublishStatusAsync(id, published, cancellationToken);
        return updated is null ? NotFound() : Ok(updated);
    }

    [HttpPost("{id:guid}/status-update")]
    [ProducesResponseType(typeof(AdminProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminProfileDto>> UpdateStatusAndShareNote(
        Guid id,
        [FromBody] AddProfileStatusUpdateRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var updatedBy = User.FindFirstValue(ClaimTypes.Name)
            ?? User.FindFirstValue(ClaimTypes.Email)
            ?? "Administrator";

        var updated = await _profileService.UpdateStatusAndShareNoteAsync(
            id,
            request,
            updatedBy,
            cancellationToken);

        return updated is null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var settings = await _settingsService.GetSettingsAsync(cancellationToken);
        if (!settings.EnableDeleteButtons)
        {
            return BadRequest(new { message = "Delete buttons are disabled in Settings." });
        }

        var deleted = await _profileService.DeleteProfileAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }
}
