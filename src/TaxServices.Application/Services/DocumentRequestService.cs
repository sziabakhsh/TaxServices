using Microsoft.EntityFrameworkCore;
using TaxServices.Application.DTOs.DocumentRequests;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.Services
{
    public class DocumentRequestService : IDocumentRequestService
    {
        private readonly ITaxServicesDbContext _context;
        private readonly ITenantContext _tenantContext;
        private readonly CaseNotifier _caseNotifier;

        public DocumentRequestService(
            ITaxServicesDbContext context,
            ITenantContext tenantContext,
            CaseNotifier caseNotifier)
        {
            _caseNotifier = caseNotifier;
            _context = context;
            _tenantContext = tenantContext;
        }

        public async Task<IEnumerable<DocumentRequestResponse>> GetByTaxCaseAsync(Guid taxCaseId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var caseExists = await _context.TaxCases
                .AsNoTracking()
                .AnyAsync(x => x.Id == taxCaseId && x.TenantId == tenantId, cancellationToken);

            if (!caseExists)
                throw new KeyNotFoundException("Tax case not found.");

            return await LoadAsync(taxCaseId, clientView: false, cancellationToken);
        }

        public async Task<IEnumerable<DocumentRequestResponse>> GetMineByTaxCaseAsync(string userId, Guid taxCaseId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var isMine = await _context.TaxCases
                .AsNoTracking()
                .AnyAsync(
                    x => x.Id == taxCaseId &&
                         x.TenantId == tenantId &&
                         x.Client.UserId == userId &&
                         x.Status != CaseStatus.Draft,
                    cancellationToken);

            if (!isMine)
                throw new KeyNotFoundException("Tax case not found.");

            return await LoadAsync(taxCaseId, clientView: true, cancellationToken);
        }

        public async Task<DocumentRequestResponse> CreateAsync(CreateDocumentRequestRequest request, string? createdByUserId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            if (string.IsNullOrWhiteSpace(request.Title))
                throw new ArgumentException("Title is required.");

            var taxCase = await _context.TaxCases
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.Id == request.TaxCaseId && x.TenantId == tenantId,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Tax case not found.");

            if (TaxCaseRules.IsClosed(taxCase.Status))
                throw new InvalidOperationException(
                    "Documents cannot be requested on a closed tax case.");

            var documentRequest = new DocumentRequest
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                TaxCaseId = taxCase.Id,
                ClientId = taxCase.ClientId,
                Title = request.Title.Trim(),
                Category = request.Category,
                Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
                Status = DocumentRequestStatus.Open,
                CreatedAt = DateTime.UtcNow,
                CreatedByUserId = createdByUserId
            };

            _context.DocumentRequests.Add(documentRequest);
            await _context.SaveChangesAsync(cancellationToken);

            var changedCase = await CaseProgress.RefreshCaseAsync(_context, taxCase.Id, tenantId, cancellationToken);
            if (changedCase != null)
                await _caseNotifier.CaseStatusChangedAsync(changedCase, cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);

            return (await LoadAsync(taxCase.Id, clientView: false, cancellationToken))
                .First(x => x.Id == documentRequest.Id);
        }

        public async Task<DocumentRequestResponse> CancelAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var documentRequest = await _context.DocumentRequests
                .FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId, cancellationToken)
                ?? throw new KeyNotFoundException("Document request not found.");

            if (documentRequest.Status == DocumentRequestStatus.Fulfilled)
                throw new InvalidOperationException(
                    "A fulfilled document request cannot be cancelled.");

            documentRequest.Status = DocumentRequestStatus.Cancelled;
            await _context.SaveChangesAsync(cancellationToken);

            var changedCase = await CaseProgress.RefreshCaseAsync(_context, documentRequest.TaxCaseId, tenantId, cancellationToken);
            if (changedCase != null)
                await _caseNotifier.CaseStatusChangedAsync(changedCase, cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);

            return (await LoadAsync(documentRequest.TaxCaseId, clientView: false, cancellationToken))
                .First(x => x.Id == id);
        }

        private async Task<List<DocumentRequestResponse>> LoadAsync(Guid taxCaseId, bool clientView, CancellationToken cancellationToken)
        {
            var tenantId = _tenantContext.TenantId;

            var requests = await _context.DocumentRequests
                .AsNoTracking()
                .Where(x => x.TaxCaseId == taxCaseId && x.TenantId == tenantId)
                .Where(x => !clientView || x.Status != DocumentRequestStatus.Cancelled)
                .OrderBy(x => x.CreatedAt)
                .ToListAsync(cancellationToken);

            var ids = requests.Select(x => x.Id).ToList();

            var files = await _context.Documents
                .AsNoTracking()
                .Where(d =>
                    d.TenantId == tenantId &&
                    d.DocumentRequestId != null &&
                    ids.Contains(d.DocumentRequestId.Value))
                .Where(d => !clientView || d.IsVisibleToClient)
                .OrderBy(d => d.UploadedAt)
                .Select(d => new
                {
                    RequestId = d.DocumentRequestId!.Value,
                    File = new DocumentRequestFileResponse
                    {
                        Id = d.Id,
                        FileName = d.OriginalFileName,
                        UploadedAt = d.UploadedAt,
                        ReviewStatus = d.ReviewStatus,
                        ReviewNote = d.ReviewNote
                    }
                })
                .ToListAsync(cancellationToken);

            return requests
                .Select(x => new DocumentRequestResponse
                {
                    Id = x.Id,
                    TaxCaseId = x.TaxCaseId,
                    ClientId = x.ClientId,
                    Title = x.Title,
                    Category = x.Category,
                    Note = x.Note,
                    Status = x.Status,
                    CreatedAt = x.CreatedAt,
                    FulfilledAt = x.FulfilledAt,
                    Documents = files
                        .Where(f => f.RequestId == x.Id)
                        .Select(f => f.File)
                        .ToList()
                })
                .ToList();
        }
    }
}
