using System.ComponentModel.DataAnnotations;
using TaxServices.Domain.Clients;

namespace TaxServices.Application.DTOs.Businesses
{
    public class ClientBusinessResponse
    {
        public Guid RelationshipId { get; set; }
        public Guid BusinessId { get; set; }
        public Guid ClientId { get; set; }
        public string LegalName { get; set; } = string.Empty;
        public string BusinessNumber { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public RelationshipType RelationshipType { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool IsActive { get; set; }
    }

    public class BusinessDetailsRequest
    {
        [Required]
        [MaxLength(200)]
        public string LegalName { get; set; } = string.Empty;

        /// <summary>
        /// The CRA business number: 9 digits, optionally with a program
        /// account such as RC0001.
        /// </summary>
        [Required]
        [MaxLength(20)]
        public string BusinessNumber { get; set; } = string.Empty;

        [MaxLength(255)]
        [EmailAddress]
        public string? Email { get; set; }

        [MaxLength(30)]
        public string? PhoneNumber { get; set; }

        [MaxLength(500)]
        public string? Address { get; set; }
    }

    public class AddClientBusinessRequest : BusinessDetailsRequest
    {
        public RelationshipType RelationshipType { get; set; } = RelationshipType.Owner;
    }
}
