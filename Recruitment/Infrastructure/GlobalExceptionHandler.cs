using System.Security.Authentication;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Recruitment.Infrastructure;

public sealed class GlobalExceptionHandler(IProblemDetailsService problemDetails, ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        var (status, title) = Map(exception);

        if (status >= 500)
            logger.LogError(exception, "Unhandled exception for {Method} {Path}", context.Request.Method, context.Request.Path);

        context.Response.StatusCode = status;

        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = status == StatusCodes.Status500InternalServerError ? null : exception.Message
            }
        });
    }

    public static (int Status, string Title) Map(Exception exception) => exception switch
    {
        KeyNotFoundException => (StatusCodes.Status404NotFound, "Not found"),
        UnauthorizedAccessException => (StatusCodes.Status403Forbidden, "Forbidden"),
        InvalidCredentialException => (StatusCodes.Status401Unauthorized, "Unauthorized"),
        ArgumentException => (StatusCodes.Status400BadRequest, "Bad request"),
        InvalidOperationException => (StatusCodes.Status409Conflict, "Conflict"),
        HttpRequestException => (StatusCodes.Status502BadGateway, "Upstream service failed"),
        _ => (StatusCodes.Status500InternalServerError, "Internal server error")
    };
}
