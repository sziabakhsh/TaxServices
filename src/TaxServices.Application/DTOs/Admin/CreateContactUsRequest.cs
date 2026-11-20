using System.ComponentModel.DataAnnotations;

namespace TaxServices.Application.DTOs.Admin
{
    public class CreateContactUsRequest
    {
        [Required]
        [StringLength(100)]
        public string FirstName { get; set; } = null!;

        [Required]
        [StringLength(100)]
        public string LastName { get; set; } = null!;

        [Required]
        [StringLength(255)]
        [EmailAddress]
        public string Email { get; set; } = null!;

        [StringLength(30)]
        public string? PhoneNumber { get; set; }

        [Required]
        [StringLength(2000)]
        public string Message { get; set; } = null!;

    }
}
