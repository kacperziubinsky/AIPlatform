using Applicant.Models;
using Applicant.Services;
using Microsoft.AspNetCore.Mvc;

namespace Applicant.Controllers;

[ApiController]
[Route("api/evaluations")]
public class EvaluationController : ControllerBase
{
    private readonly CandidateEvaluator _evaluator;
    private readonly ILogger<EvaluationController> _logger;

    public EvaluationController(CandidateEvaluator evaluator, ILogger<EvaluationController> logger)
    {
        _evaluator = evaluator;
        _logger = logger;
    }

    [HttpPost]
    public async Task<ActionResult<EvaluationResponse>> Post(EvaluationRequest request, CancellationToken ct)
    {
        if (request.Offer.Requirements.Count == 0)
            return Problem(detail: "At least one requirement is needed to evaluate a candidate.",
                statusCode: StatusCodes.Status400BadRequest);

        try
        {
            return Ok(await _evaluator.EvaluateAsync(request, ct));
        }
        catch (LlmOutputException ex)
        {
            _logger.LogWarning(ex, "Candidate evaluation failed: invalid LLM output");
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status502BadGateway);
        }
    }
}
