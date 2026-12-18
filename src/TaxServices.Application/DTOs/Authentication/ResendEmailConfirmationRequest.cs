using System.ComponentModel.DataAnnotations;

namespace TaxServices.Application.DTOs.Authentication;

public class ResendEmailConfirmationRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
}
