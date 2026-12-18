using System.ComponentModel.DataAnnotations;

namespace TaxServices.Application.DTOs.Cases
{
    /// <summary>
    /// A client asks for a service from the portal.
    /// The client is the signed-in user; staff assign the employee later.
    /// </summary>
    public class CreateMyTaxCaseRequest
    {
        public Guid ServiceId { get; set; }

        /// <summary>
        /// One of the client's own businesses, for corporate work.
        /// </summary>
        public Guid? BusinessId { get; set; }

        [Range(2000, 2100)]
        public int TaxYear { get; set; }

        [MaxLength(2000)]
        public string? Description { get; set; }
    }
}
