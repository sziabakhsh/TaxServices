using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using TaxServices.Application.Exceptions;
using System.ComponentModel.DataAnnotations;

namespace TaxServices.Api.Exceptions;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(
        ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        _logger.LogError(
            exception,
            "Unhandled exception occurred. TraceId: {TraceId}",
            httpContext.TraceIdentifier);

        var statusCode = StatusCodes.Status500InternalServerError;
        var title = "An unexpected error occurred.";
        var detail =
            "An internal server error occurred. Please try again later.";
        string? errorCode = null;
         
        if (exception is ArgumentException or ValidationException)
        {
            statusCode = StatusCodes.Status400BadRequest;
            title = "Validation error.";
            detail = exception.Message;
        }
        else if (exception is KeyNotFoundException)
        {
            statusCode = StatusCodes.Status404NotFound;
            title = "Resource not found.";
            detail = exception.Message;
        }
        else if (exception is InvalidOperationException)
        {
            statusCode = StatusCodes.Status409Conflict;
            title = "Operation conflict.";
            detail = exception.Message;
        }
        else if (exception is DuplicateUserException)
        {
            statusCode = StatusCodes.Status409Conflict;
            title = "User already exists.";
            detail = exception.Message;
        }
        else if (exception is InvitationNotAllowedException)
        {
            statusCode = StatusCodes.Status409Conflict;
            title = "Invitation cannot be sent.";
            detail = exception.Message;
        }
        else if (exception is InvalidCredentialsException)
        {
            statusCode = StatusCodes.Status401Unauthorized;
            title = "Authentication failed.";
            detail = exception.Message;
        }
        else if (exception is InvalidTwoFactorCodeException)
        {
            statusCode = StatusCodes.Status401Unauthorized;
            title = "Two-factor authentication failed.";
            detail = exception.Message;
        }
        else if (exception is InactiveAccountException)
        {
            statusCode = StatusCodes.Status403Forbidden;
            title = "Account inactive.";
            detail = exception.Message;
        }
        else if (exception is EmailNotConfirmedException)
        {
            statusCode = StatusCodes.Status403Forbidden;
            title = "Email not confirmed.";
            detail = exception.Message;
            errorCode = "email_not_confirmed";
        }

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = httpContext.Request.Path
        };

        problemDetails.Extensions["traceId"] =
            httpContext.TraceIdentifier;

        if (errorCode is not null)
        {
            problemDetails.Extensions["code"] = errorCode;
        }

        httpContext.Response.StatusCode = statusCode;

        await httpContext.Response.WriteAsJsonAsync(
            problemDetails,
            cancellationToken);

        return true;
    }
}