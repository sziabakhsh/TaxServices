using System.ComponentModel.DataAnnotations;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.DTOs.DocumentRequests
{
    public class CreateDocumentRequestRequest
    {
        public Guid TaxCaseId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        public DocumentCategory Category { get; set; } = DocumentCategory.Other;

        [MaxLength(1000)]
        public string? Note { get; set; }
    }
}
