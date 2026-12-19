using Microsoft.EntityFrameworkCore;
using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Application.Exceptions;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.Services
{
    public class DocumentService : IDocumentService
    {
        private readonly ITaxServicesDbContext _context;
        private readonly IFileStorageService _fileStorageService;
        private readonly ITenantContext _tenantContext;
        private readonly IFileEncryptionService _fileEncryptionService;
        private readonly FileUploadValidator _fileUploadValidator;
        private readonly CaseNotifier _caseNotifier;

        public DocumentService(
            ITaxServicesDbContext context,
            IFileStorageService fileStorageService,
            ITenantContext tenantContext,
            IFileEncryptionService fileEncryptionService,
            FileUploadValidator fileUploadValidator,
            CaseNotifier caseNotifier)
        {
            _caseNotifier = caseNotifier;
            _context = context;
            _fileStorageService = fileStorageService;
            _tenantContext = tenantContext;
            _fileEncryptionService = fileEncryptionService;
            _fileUploadValidator = fileUploadValidator;
        }

        public async Task<DocumentResponse> UploadAsync(UploadDocumentRequest request, CancellationToken cancellationToken = default)
        {
            //UploadFileException.CheckFileValidation(request);
            _fileUploadValidator.Validate(request);
            var clientExists = await _context.Clients
                .AsNoTracking()
                .AnyAsync(
                    c => c.Id == request.ClientId &&
                         c.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (!clientExists)
                throw new ArgumentException("Client does not exist.");

            var isClientUpload = request.Source == DocumentSource.Client;
            var taxYear = request.TaxYear;
            var category = request.Category;
            DocumentRequest? documentRequest = null;

            if (request.DocumentRequestId.HasValue)
            {
                documentRequest = await _context.DocumentRequests
                    .FirstOrDefaultAsync(
                        r => r.Id == request.DocumentRequestId.Value &&
                             r.ClientId == request.ClientId &&
                             r.TenantId == _tenantContext.TenantId,
                        cancellationToken)
                    ?? throw new ArgumentException(
                        "Document request does not exist or does not belong to this client.");

                if (request.TaxCaseId.HasValue &&
                    request.TaxCaseId != documentRequest.TaxCaseId)
                {
                    throw new ArgumentException(
                        "The document request belongs to another tax case.");
                }

                if (documentRequest.Status is DocumentRequestStatus.Cancelled
                    or DocumentRequestStatus.Fulfilled)
                {
                    throw new InvalidOperationException(
                        "This document request is no longer waiting for a file.");
                }

                request.TaxCaseId = documentRequest.TaxCaseId;

                if (category == DocumentCategory.Other)
                    category = documentRequest.Category;
            }

            if (request.TaxCaseId.HasValue)
            {
                var taxCase = await _context.TaxCases
                    .AsNoTracking()
                    .Where(tc => tc.Id == request.TaxCaseId.Value &&
                                 tc.ClientId == request.ClientId &&
                                 tc.TenantId == _tenantContext.TenantId)
                    .Select(tc => new { tc.TaxYear, tc.Status })
                    .FirstOrDefaultAsync(cancellationToken);

                if (taxCase == null)
                    throw new ArgumentException(
                        "Tax case does not exist or does not belong to this client.");

                if (isClientUpload
                        ? !TaxCaseRules.AcceptsClientDocuments(taxCase.Status)
                        : !TaxCaseRules.AcceptsStaffDocuments(taxCase.Status))
                {
                    throw new InvalidOperationException(
                        "This tax case is not accepting documents.");
                }

                // A document in a case always belongs to the year of the case.
                taxYear = taxCase.TaxYear;
            }

            if (taxYear.HasValue && (taxYear < 2000 || taxYear > 2100))
                throw new ArgumentException("Tax year must be between 2000 and 2100.");

            var extension = Path.GetExtension(request.FileName);

            var storedFileName = $"{Guid.NewGuid()}{extension}";

            var storagePath =
                $"{_tenantContext.TenantId}/{request.ClientId}/{storedFileName}";

            await using var encryptedStream = await _fileEncryptionService.EncryptAsync(request.Content, cancellationToken);

            await _fileStorageService.UploadAsync(
                encryptedStream,
                storagePath,
                "application/octet-stream",
                cancellationToken);

            var document = new Document
            {
                TenantId = _tenantContext.TenantId,
                ClientId = request.ClientId,
                TaxCaseId = request.TaxCaseId,
                OriginalFileName = request.FileName,
                StoredFileName = storedFileName,
                StoragePath = storagePath,
                ContentType = request.ContentType,
                FileSize = request.FileSize,
                UploadedAt = DateTime.UtcNow,
                Category = category,
                DocumentRequestId = documentRequest?.Id,
                TaxYear = taxYear,
                Source = request.Source,
                UploadedByUserId = request.UploadedByUserId,
                // What a client uploads is always theirs to see.
                IsVisibleToClient = isClientUpload || request.IsVisibleToClient,
                // Staff files need no review; client files wait for one.
                ReviewStatus = isClientUpload
                    ? DocumentReviewStatus.Pending
                    : DocumentReviewStatus.Accepted,
                ReviewedAt = isClientUpload ? null : DateTime.UtcNow
            };

            _context.Documents.Add(document);

            if (isClientUpload)
                await _caseNotifier.ClientUploadedAsync(document, cancellationToken);

            await _context.SaveChangesAsync(cancellationToken);

            if (documentRequest != null && document.TaxCaseId.HasValue)
            {
                await CaseProgress.RefreshRequestAsync(_context, documentRequest, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);

                var changedCase = await CaseProgress.RefreshCaseAsync(_context, document.TaxCaseId.Value, document.TenantId, cancellationToken);
                if (changedCase != null)
                    await _caseNotifier.CaseStatusChangedAsync(changedCase, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);
            }

            var response = await GetDocumentResponseQuery()
                .FirstAsync(
                    d => d.Id == document.Id,
                    cancellationToken);

            return response;
        }

        public async Task<IEnumerable<DocumentResponse>> GetByClientAsync(Guid clientId, CancellationToken cancellationToken = default)
        {
            return await GetDocumentResponseQuery()
                .Where(d => d.ClientId == clientId)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<IEnumerable<DocumentResponse>> GetByTaxCaseAsync(Guid taxCaseId, CancellationToken cancellationToken = default)
        {
            var taxCaseExists = await _context.TaxCases
                .AsNoTracking()
                .AnyAsync(
                    tc => tc.Id == taxCaseId &&
                          tc.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (!taxCaseExists)
                throw new ArgumentException("Tax case does not exist.");

            return await GetDocumentResponseQuery()
                .Where(d => d.TaxCaseId == taxCaseId)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<DocumentResponse?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            return await GetDocumentResponseQuery()
                .FirstOrDefaultAsync(d => d.Id == id, cancellationToken);
        }

        public async Task<Stream?> DownloadAsync(
            Guid id,
            CancellationToken cancellationToken = default)
        {
            var document = await _context.Documents
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    d => d.Id == id &&
                         d.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (document == null)
                return null;

            await using var encryptedStream =
                await _fileStorageService.DownloadAsync(
                    document.StoragePath,
                    cancellationToken);

            return await _fileEncryptionService.DecryptAsync(
                encryptedStream,
                cancellationToken);
        }
        public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == id &&
                         d.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (document == null)
                return;

            var hasSignatureHistory = await _context.DocumentSignatures
                .AsNoTracking()
                .AnyAsync(
                    s => s.DocumentId == id &&
                         s.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (hasSignatureHistory)
                throw new InvalidOperationException(
                    "A document with signature history cannot be deleted.");

            await EnsureCaseIsNotClosedAsync(
                document.TaxCaseId,
                "This file belongs to a completed or cancelled case. Reopen the case before deleting it.",
                cancellationToken);

            await _fileStorageService.DeleteAsync(
                document.StoragePath,
                cancellationToken);

            _context.Documents.Remove(document);

            await _context.SaveChangesAsync(cancellationToken);
        }

        public async Task<IEnumerable<DocumentResponse>> GetByClientIdAsync(Guid clientId, CancellationToken cancellationToken = default)
        {
            var clientExists = await _context.Clients
                .AsNoTracking()
                .AnyAsync(
                    c => c.Id == clientId &&
                         c.TenantId == _tenantContext.TenantId,
                    cancellationToken);

            if (!clientExists)
                throw new ArgumentException("Client does not exist.");

            return await GetDocumentResponseQuery()
                .Where(d => d.ClientId == clientId)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<PagedResult<DocumentResponse>> GetAllAsync(DocumentQueryParameters parameters, CancellationToken cancellationToken = default)
        {
            var query = GetDocumentResponseQuery();

            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var search = parameters.Search.Trim();

                query = query.Where(d =>
                    d.FileName.Contains(search) ||
                    d.ClientName.Contains(search) ||
                    (d.ServiceName != null &&
                     d.ServiceName.Contains(search)));
            }

            if (parameters.ClientId.HasValue)
            {
                query = query.Where(d =>
                    d.ClientId == parameters.ClientId.Value);
            }

            if (parameters.TaxCaseId.HasValue)
            {
                query = query.Where(d =>
                    d.TaxCaseId == parameters.TaxCaseId.Value);
            }

            if (parameters.TaxYear.HasValue)
            {
                query = query.Where(d =>
                    d.TaxYear == parameters.TaxYear.Value);
            }

            if (parameters.Category.HasValue)
            {
                query = query.Where(d =>
                    d.Category == parameters.Category.Value);
            }

            if (parameters.Source.HasValue)
            {
                query = query.Where(d =>
                    d.Source == parameters.Source.Value);
            }

            var totalCount =
                await query.CountAsync(cancellationToken);

            var items = await query
                .OrderByDescending(d => d.UploadedAt)
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync(cancellationToken);

            return new PagedResult<DocumentResponse>
            {
                Items = items,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize,
                TotalCount = totalCount
            };
        }

        /// <summary>
        /// A completed or cancelled case is the record of the work: its files stay.
        /// </summary>
        private async Task EnsureCaseIsNotClosedAsync(
            Guid? taxCaseId,
            string message,
            CancellationToken cancellationToken)
        {
            if (!taxCaseId.HasValue)
                return;

            var caseIsClosed = await _context.TaxCases
                .AsNoTracking()
                .AnyAsync(
                    c => c.Id == taxCaseId.Value &&
                         c.TenantId == _tenantContext.TenantId &&
                         (c.Status == CaseStatus.Completed ||
                          c.Status == CaseStatus.Cancelled),
                    cancellationToken);

            if (caseIsClosed)
                throw new InvalidOperationException(message);
        }

        public async Task AssignToCaseAsync(Guid documentId, Guid? taxCaseId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == documentId &&
                         d.TenantId == tenantId,
                    cancellationToken);

            if (document is null)
            {
                throw new KeyNotFoundException("Document not found.");
            }

            var hasSignatureHistory = await _context.DocumentSignatures
                .AsNoTracking()
                .AnyAsync(
                    s => s.DocumentId == documentId &&
                         s.TenantId == tenantId,
                    cancellationToken);

            if (hasSignatureHistory)
                throw new InvalidOperationException(
                    "A document with signature history cannot be moved to another tax case.");

            if (document.TaxCaseId != taxCaseId)
            {
                await EnsureCaseIsNotClosedAsync(
                    document.TaxCaseId,
                    "This file belongs to a completed or cancelled case. Reopen the case before moving it.",
                    cancellationToken);
            }

            var previousRequestId = document.DocumentRequestId;

            // null means remove the document from its current case
            if (taxCaseId is null)
            {
                // The document keeps the year it had in the case.
                document.TaxCaseId = null;
                document.DocumentRequestId = null;

                await _context.SaveChangesAsync(cancellationToken);
                await RefreshDetachedRequestAsync(previousRequestId, document.DocumentRequestId, cancellationToken);
                return;
            }

            var taxCase = await _context.TaxCases
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    c => c.Id == taxCaseId.Value &&
                         c.TenantId == tenantId,
                    cancellationToken);

            if (taxCase is null)
            {
                throw new KeyNotFoundException("Tax case not found.");
            }

            if (taxCase.ClientId != document.ClientId)
            {
                throw new ArgumentException(
                    "The document and tax case must belong to the same client.");
            }

            if (!TaxCaseRules.AcceptsStaffDocuments(taxCase.Status))
            {
                throw new InvalidOperationException(
                    "A document cannot be moved into a cancelled tax case.");
            }

            if (document.TaxCaseId != taxCase.Id)
                document.DocumentRequestId = null;

            document.TaxCaseId = taxCase.Id;
            document.TaxYear = taxCase.TaxYear;

            await _context.SaveChangesAsync(cancellationToken);
            await RefreshDetachedRequestAsync(previousRequestId, document.DocumentRequestId, cancellationToken);
        }

        /// <summary>
        /// A file taken out of its checklist line may leave that line open again.
        /// </summary>
        private async Task RefreshDetachedRequestAsync(Guid? previousRequestId, Guid? currentRequestId, CancellationToken cancellationToken)
        {
            if (!previousRequestId.HasValue || previousRequestId == currentRequestId)
                return;

            var documentRequest = await _context.DocumentRequests
                .FirstOrDefaultAsync(r => r.Id == previousRequestId.Value, cancellationToken);

            if (documentRequest == null)
                return;

            await CaseProgress.RefreshRequestAsync(_context, documentRequest, cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);

            var changedCase = await CaseProgress.RefreshCaseAsync(_context, documentRequest.TaxCaseId, documentRequest.TenantId, cancellationToken);
            if (changedCase != null)
                await _caseNotifier.CaseStatusChangedAsync(changedCase, cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);
        }

        public async Task<IEnumerable<DocumentResponse>> GetVisibleToClientAsync(Guid clientId, CancellationToken cancellationToken = default)
        {
            return await GetDocumentResponseQuery()
                .Where(d => d.ClientId == clientId && d.IsVisibleToClient)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<DocumentResponse?> GetVisibleToClientByIdAsync(Guid clientId, Guid id, CancellationToken cancellationToken = default)
        {
            return await GetDocumentResponseQuery()
                .FirstOrDefaultAsync(
                    d => d.Id == id &&
                         d.ClientId == clientId &&
                         d.IsVisibleToClient,
                    cancellationToken);
        }

        public async Task<DocumentResponse> UpdateVisibilityAsync(Guid id, bool isVisibleToClient, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == id && d.TenantId == tenantId,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Document not found.");

            if (!isVisibleToClient)
            {
                if (document.Source == DocumentSource.Client)
                    throw new InvalidOperationException(
                        "A document the client uploaded cannot be hidden from the client.");

                var hasSignatureHistory = await _context.DocumentSignatures
                    .AsNoTracking()
                    .AnyAsync(
                        s => s.DocumentId == id && s.TenantId == tenantId,
                        cancellationToken);

                if (hasSignatureHistory)
                    throw new InvalidOperationException(
                        "A document sent for signature cannot be hidden from the client.");
            }

            document.IsVisibleToClient = isVisibleToClient;

            await _context.SaveChangesAsync(cancellationToken);

            return await GetDocumentResponseQuery()
                .FirstAsync(d => d.Id == id, cancellationToken);
        }

        public async Task<DocumentResponse> UpdateDetailsAsync(Guid id, UpdateDocumentDetailsRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == id && d.TenantId == tenantId,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Document not found.");

            document.Category = request.Category;

            // A document in a case keeps the year of the case.
            if (document.TaxCaseId == null)
                document.TaxYear = request.TaxYear;

            await _context.SaveChangesAsync(cancellationToken);

            return await GetDocumentResponseQuery()
                .FirstAsync(d => d.Id == id, cancellationToken);
        }

        public async Task DeleteMineAsync(Guid clientId, Guid id, CancellationToken cancellationToken = default)
        {
            var document = await FindMineWaitingForReviewAsync(clientId, id, cancellationToken);
            var tenantId = document.TenantId;
            var documentRequestId = document.DocumentRequestId;

            _context.Documents.Remove(document);
            await _context.SaveChangesAsync(cancellationToken);

            await _fileStorageService.DeleteAsync(document.StoragePath, cancellationToken);

            // The line of the checklist goes back to "needed". No email: the
            // client just did this.
            if (documentRequestId.HasValue)
            {
                var documentRequest = await _context.DocumentRequests
                    .FirstAsync(r => r.Id == documentRequestId.Value, cancellationToken);

                await CaseProgress.RefreshRequestAsync(_context, documentRequest, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);

                await CaseProgress.RefreshCaseAsync(_context, documentRequest.TaxCaseId, tenantId, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);
            }
        }

        public async Task<DocumentResponse> UpdateMineDetailsAsync(Guid clientId, Guid id, UpdateDocumentDetailsRequest request, CancellationToken cancellationToken = default)
        {
            var document = await FindMineWaitingForReviewAsync(clientId, id, cancellationToken);

            document.Category = request.Category;

            // A document in a case keeps the year of the case.
            if (document.TaxCaseId == null)
                document.TaxYear = request.TaxYear;

            await _context.SaveChangesAsync(cancellationToken);

            return await GetDocumentResponseQuery()
                .FirstAsync(d => d.Id == id, cancellationToken);
        }

        /// <summary>
        /// A file the client sent and staff have not reviewed yet. After a
        /// review the file stays as it is, so the review keeps its meaning.
        /// </summary>
        private async Task<Document> FindMineWaitingForReviewAsync(Guid clientId, Guid id, CancellationToken cancellationToken)
        {
            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == id &&
                         d.ClientId == clientId &&
                         d.TenantId == _tenantContext.TenantId,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Document not found.");

            if (document.Source != DocumentSource.Client)
                throw new InvalidOperationException(
                    "Only files you sent can be changed.");

            if (document.ReviewStatus != DocumentReviewStatus.Pending)
                throw new InvalidOperationException(
                    "This file has already been reviewed and can no longer be changed.");

            return document;
        }

        public async Task<DocumentResponse> ReviewAsync(Guid id, ReviewDocumentRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var document = await _context.Documents
                .FirstOrDefaultAsync(
                    d => d.Id == id && d.TenantId == tenantId,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Document not found.");

            if (document.Source != DocumentSource.Client)
                throw new InvalidOperationException(
                    "Only documents the client sent are reviewed.");

            var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();

            if (!request.Accepted && note == null)
                throw new ArgumentException(
                    "Tell the client why the document is rejected.");

            document.ReviewStatus = request.Accepted
                ? DocumentReviewStatus.Accepted
                : DocumentReviewStatus.Rejected;
            document.ReviewNote = note;
            document.ReviewedAt = DateTime.UtcNow;

            if (!request.Accepted)
                await _caseNotifier.DocumentRejectedAsync(document, cancellationToken);

            await _context.SaveChangesAsync(cancellationToken);

            if (document.DocumentRequestId.HasValue)
            {
                var documentRequest = await _context.DocumentRequests
                    .FirstAsync(r => r.Id == document.DocumentRequestId.Value, cancellationToken);

                await CaseProgress.RefreshRequestAsync(_context, documentRequest, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);

                var changedCase = await CaseProgress.RefreshCaseAsync(_context, documentRequest.TaxCaseId, tenantId, cancellationToken);
                if (changedCase != null)
                    await _caseNotifier.CaseStatusChangedAsync(changedCase, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);
            }

            return await GetDocumentResponseQuery()
                .FirstAsync(d => d.Id == id, cancellationToken);
        }

        private static DocumentResponse MapToResponse(Document document)
        {
            return new DocumentResponse
            {
                Id = document.Id,
                ClientId = document.ClientId,
                TaxCaseId = document.TaxCaseId,
                FileName = document.OriginalFileName,
                ContentType = document.ContentType,
                FileSize = document.FileSize,
                UploadedAt = document.UploadedAt,
                TaxYear = document.TaxYear,
                Category = document.Category,
                Source = document.Source,
                IsVisibleToClient = document.IsVisibleToClient,
                ReviewStatus = document.ReviewStatus,
                ReviewNote = document.ReviewNote,
                ReviewedAt = document.ReviewedAt
            };
        }

        private IQueryable<DocumentResponse> GetDocumentResponseQuery()
        {
            var tenantId = _tenantContext.TenantId;

            return
                from d in _context.Documents.AsNoTracking()

                join c in _context.Clients.AsNoTracking()
                    on new { d.ClientId, d.TenantId }
                    equals new { ClientId = c.Id, c.TenantId }

                join tc in _context.TaxCases.AsNoTracking()
                    on new
                    {
                        TaxCaseId = d.TaxCaseId,
                        d.TenantId
                    }
                    equals new
                    {
                        TaxCaseId = (Guid?)tc.Id,
                        tc.TenantId
                    }
                    into taxCaseGroup

                from tc in taxCaseGroup.DefaultIfEmpty()

                join s in _context.Services.AsNoTracking()
                    on new
                    {
                        ServiceId = (Guid?)tc.ServiceId,
                        tc.TenantId
                    }
                    equals new
                    {
                        ServiceId = (Guid?)s.Id,
                        s.TenantId
                    }
                    into serviceGroup

                from s in serviceGroup.DefaultIfEmpty()

                join r in _context.DocumentRequests.AsNoTracking()
                    on d.DocumentRequestId equals (Guid?)r.Id
                    into requestGroup
                from r in requestGroup.DefaultIfEmpty()

                where d.TenantId == tenantId

                select new DocumentResponse
                {
                    Id = d.Id,
                    ClientId = d.ClientId,
                    ClientName = c.FirstName + " " + c.LastName,

                    TaxCaseId = d.TaxCaseId,

                    FileName = d.OriginalFileName,
                    ContentType = d.ContentType,
                    FileSize = d.FileSize,
                    UploadedAt = d.UploadedAt,

                    TaxYear = d.TaxYear,
                    DocumentRequestId = d.DocumentRequestId,
                    DocumentRequestTitle = r != null ? r.Title : null,
                    Category = d.Category,
                    Source = d.Source,
                    IsVisibleToClient = d.IsVisibleToClient,
                    ReviewStatus = d.ReviewStatus,
                    ReviewNote = d.ReviewNote,
                    ReviewedAt = d.ReviewedAt,

                    CaseStatus = tc != null
                        ? tc.Status
                        : null,

                    ServiceName = s != null
                        ? s.Name
                        : null
                };
        }
    }
}