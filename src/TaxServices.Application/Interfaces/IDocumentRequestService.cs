using TaxServices.Application.DTOs.DocumentRequests;

namespace TaxServices.Application.Interfaces
{
    public interface IDocumentRequestService
    {
        Task<IEnumerable<DocumentRequestResponse>> GetByTaxCaseAsync(Guid taxCaseId, CancellationToken cancellationToken = default);
        Task<IEnumerable<DocumentRequestResponse>> GetMineByTaxCaseAsync(string userId, Guid taxCaseId, CancellationToken cancellationToken = default);
        Task<DocumentRequestResponse> CreateAsync(CreateDocumentRequestRequest request, string? createdByUserId, CancellationToken cancellationToken = default);
        Task<DocumentRequestResponse> CancelAsync(Guid id, CancellationToken cancellationToken = default);
    }
}
