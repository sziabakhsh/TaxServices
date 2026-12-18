using System.ComponentModel.DataAnnotations;
using TaxServices.Domain.Common;

namespace TaxServices.Domain.Documents
{
    /// <summary>
    /// One line of the checklist of a tax case: a document staff needs from
    /// the client, such as "T4 from your employer".
    /// </summary>
    public class DocumentRequest : Entity
    {
        public Guid TaxCaseId { get; set; }

        public Guid ClientId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        public DocumentCategory Category { get; set; } = DocumentCategory.Other;

        [MaxLength(1000)]
        public string? Note { get; set; }

        public DocumentRequestStatus Status { get; set; } = DocumentRequestStatus.Open;

        public DateTime CreatedAt { get; set; }

        [MaxLength(450)]
        public string? CreatedByUserId { get; set; }

        public DateTime? FulfilledAt { get; set; }
    }
}
