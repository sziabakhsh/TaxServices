
using System.ComponentModel.DataAnnotations;
using TaxServices.Domain.Admin;

namespace TaxServices.Application.DTOs.Admin
{
    public class ContactUsDto
    {
        public Guid Id { get; set; }
        public string FirstName { get; set; } = null!;
        public string LastName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? PhoneNumber { get; set; }
        public string Message { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public ContactUsStatus Status { get; set; }
        public Guid TenantId { get; set; }
    }
}
