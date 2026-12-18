using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using TaxServices.Domain.Clients;
using TaxServices.Domain.Common;

namespace TaxServices.Domain.Documents
{
    public class Document : Entity
    {
        public Guid ClientId { get; set; }

        public Guid? TaxCaseId { get; set; }

        [Required]
        [MaxLength(255)]
        public string OriginalFileName { get; set; } = string.Empty;

        [Required]
        [MaxLength(255)]
        public string StoredFileName { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string ContentType { get; set; } = string.Empty;

        public long FileSize { get; set; }

        [Required]
        [MaxLength(500)]
        public string StoragePath { get; set; } = string.Empty;

        public DateTime UploadedAt { get; set; }

        public int EncryptionVersion { get; set; } = 1;

        public DocumentCategory Category { get; set; } = DocumentCategory.Other;

        /// <summary>
        /// The checklist line of the case that this document answers, if any.
        /// </summary>
        public Guid? DocumentRequestId { get; set; }

        /// <summary>
        /// The tax year the document belongs to. When the document is in a
        /// tax case it is always the year of that case.
        /// </summary>
        public int? TaxYear { get; set; }

        public DocumentSource Source { get; set; } = DocumentSource.Client;

        [MaxLength(450)]
        public string? UploadedByUserId { get; set; }

        /// <summary>
        /// False for internal staff files (working papers, drafts) that the
        /// client must not see.
        /// </summary>
        public bool IsVisibleToClient { get; set; } = true;

        public DocumentReviewStatus ReviewStatus { get; set; } = DocumentReviewStatus.Pending;

        [MaxLength(1000)]
        public string? ReviewNote { get; set; }

        public DateTime? ReviewedAt { get; set; }

        [ForeignKey(nameof(ClientId))]
        public Client Client { get; set; } = null!;
    }
}