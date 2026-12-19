using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Documents;

namespace TaxServices.Application.Interfaces
{
    public interface IDocumentService
    {
        Task<DocumentResponse> UploadAsync(UploadDocumentRequest request, CancellationToken cancellationToken = default);

        Task<IEnumerable<DocumentResponse>> GetByClientAsync(Guid clientId, CancellationToken cancellationToken = default);

        Task<IEnumerable<DocumentResponse>> GetByTaxCaseAsync(Guid taxCaseId, CancellationToken cancellationToken = default);

        Task<DocumentResponse?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

        Task<Stream?> DownloadAsync(Guid id, CancellationToken cancellationToken = default);

        Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);

        Task<IEnumerable<DocumentResponse>> GetByClientIdAsync(Guid clientId, CancellationToken cancellationToken = default);

        Task<PagedResult<DocumentResponse>> GetAllAsync(DocumentQueryParameters parameters, CancellationToken cancellationToken = default);

        Task AssignToCaseAsync(Guid documentId, Guid? taxCaseId, CancellationToken cancellationToken = default);
        Task<IEnumerable<DocumentResponse>> GetVisibleToClientAsync(Guid clientId, CancellationToken cancellationToken = default);
        Task<DocumentResponse?> GetVisibleToClientByIdAsync(Guid clientId, Guid id, CancellationToken cancellationToken = default);
        Task<DocumentResponse> UpdateVisibilityAsync(Guid id, bool isVisibleToClient, CancellationToken cancellationToken = default);
        Task<DocumentResponse> ReviewAsync(Guid id, ReviewDocumentRequest request, CancellationToken cancellationToken = default);
        Task<DocumentResponse> UpdateDetailsAsync(Guid id, UpdateDocumentDetailsRequest request, CancellationToken cancellationToken = default);

        /// <summary>The client removes a file they sent, while it still waits for a review.</summary>
        Task DeleteMineAsync(Guid clientId, Guid id, CancellationToken cancellationToken = default);

        /// <summary>The client corrects the category or year of a file they sent, while it still waits for a review.</summary>
        Task<DocumentResponse> UpdateMineDetailsAsync(Guid clientId, Guid id, UpdateDocumentDetailsRequest request, CancellationToken cancellationToken = default);
    }
}