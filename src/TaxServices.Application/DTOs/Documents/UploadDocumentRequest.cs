using TaxServices.Domain.Documents;

namespace TaxServices.Application.DTOs.Documents
{
    public class UploadDocumentRequest
    {
        public Guid ClientId { get; set; }

        public Guid? TaxCaseId { get; set; }

        /// <summary>
        /// The checklist line this file answers. It puts the file in the case
        /// of that line.
        /// </summary>
        public Guid? DocumentRequestId { get; set; }

        public string FileName { get; set; } = string.Empty;

        public string ContentType { get; set; } = string.Empty;

        public long FileSize { get; set; }

        public Stream Content { get; set; } = Stream.Null;

        public DocumentCategory Category { get; set; } = DocumentCategory.Other;

        /// <summary>
        /// Used only when the document is not in a tax case; otherwise the
        /// year of the case wins.
        /// </summary>
        public int? TaxYear { get; set; }

        public DocumentSource Source { get; set; } = DocumentSource.Client;

        public string? UploadedByUserId { get; set; }

        public bool IsVisibleToClient { get; set; } = true;
    }
}