using Applicant.Models;
using Applicant.Services;
using Microsoft.AspNetCore.Mvc;

namespace Applicant.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ApplicantController : ControllerBase
{
    private readonly CvParser _parser;
    private readonly ILogger<ApplicantController> _logger;

    public ApplicantController(CvParser parser, ILogger<ApplicantController> logger)
    {
        _parser = parser;
        _logger = logger;
    }

    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<ActionResult<ApplicantProfile>> Post(IFormFile? file, CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            return Problem(detail: "Bad file.", statusCode: StatusCodes.Status400BadRequest);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!CvTextExtractor.SupportedExtensions.Contains(extension))
            return Problem(detail: "Only PDF and DOCX files are supported.", statusCode: StatusCodes.Status400BadRequest);

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms, ct);
        ms.Position = 0;

        string text;
        try
        {
            text = CvTextExtractor.Extract(ms, file.FileName);
        }
        catch (CvFormatException ex)
        {
            _logger.LogInformation(ex, "CV file {FileName} could not be read", file.FileName);
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }

        if (string.IsNullOrWhiteSpace(text))
        {
            _logger.LogInformation("CV file {FileName} contains no text", file.FileName);
            return Problem(detail: "The CV contains no text (scanned image?).", statusCode: StatusCodes.Status422UnprocessableEntity);
        }

        try
        {
            return Ok(await _parser.ParseAsync(text, ct));
        }
        catch (LlmOutputException ex)
        {
            _logger.LogWarning(ex, "CV parsing failed: invalid LLM output");
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status502BadGateway);
        }
    }
}
