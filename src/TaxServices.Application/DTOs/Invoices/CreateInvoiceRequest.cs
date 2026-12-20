
using System.ComponentModel.DataAnnotations;

namespace TaxServices.Application.DTOs.Invoices
{
    public class CreateInvoiceRequest
    {
        [Required]
        public Guid ClientId { get; set; }

        public Guid? TaxCaseId { get; set; }

        /// <summary>
        /// Set when staff confirmed that the case, which already has an
        /// invoice that is not cancelled, should get another one.
        /// </summary>
        public bool AllowAnotherInvoiceForCase { get; set; }

        [Required]
        public DateTime IssueDate { get; set; }

        [Required]
        public DateTime DueDate { get; set; }

        [Range(0, 100)]
        public decimal TaxRate { get; set; }

        [MaxLength(2000)]
        public string? Notes { get; set; }

        [Required]
        [MinLength(1)]
        public List<InvoiceItemRequest> Items { get; set; } = [];
    }
}
