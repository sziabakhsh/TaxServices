using TaxServices.Domain.Documents;

namespace TaxServices.Application.DTOs.DocumentRequests
{
    public class DocumentRequestResponse
    {
        public Guid Id { get; set; }
        public Guid TaxCaseId { get; set; }
        public Guid ClientId { get; set; }
        public string Title { get; set; } = string.Empty;
        public DocumentCategory Category { get; set; }
        public string? Note { get; set; }
        public DocumentRequestStatus Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? FulfilledAt { get; set; }
        public List<DocumentRequestFileResponse> Documents { get; set; } = new();
    }

    public class DocumentRequestFileResponse
    {
        public Guid Id { get; set; }
        public string FileName { get; set; } = string.Empty;
        public DateTime UploadedAt { get; set; }
        public DocumentReviewStatus ReviewStatus { get; set; }
        public string? ReviewNote { get; set; }
    }
}
