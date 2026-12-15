using Applicant.Models;
using Applicant.Services;
using Microsoft.AspNetCore.Mvc;

namespace Applicant.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OfferAnaliseController : ControllerBase
{
    private readonly OfferAnalyser _analyser;
    private readonly ILogger<OfferAnaliseController> _logger;

    public OfferAnaliseController(OfferAnalyser analyser, ILogger<OfferAnaliseController> logger)
    {
        _analyser = analyser;
        _logger = logger;
    }

    [HttpPost]
    [RequestSizeLimit(11 * 1024 * 1024)]
    public async Task<ActionResult<OfferAnalise>> Post(IFormFile file, [FromForm] string offer, CancellationToken ct = default)
    {
        try
        {
            await using var stream = file.OpenReadStream();
            var text = CvTextExtractor.Extract(stream, file.FileName);

            if (string.IsNullOrWhiteSpace(text))
                return Problem(detail: "The CV contains no text (scanned image?).", statusCode: StatusCodes.Status422UnprocessableEntity);

            return Ok(await _analyser.AnalyseAsync(offer, text, ct));
        }
        catch (CvFormatException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (LlmOutputException ex)
        {
            _logger.LogWarning(ex, "CV analysis failed: invalid LLM output");
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status502BadGateway);
        }
    }
}
