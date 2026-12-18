using Microsoft.EntityFrameworkCore;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.Services
{
    /// <summary>
    /// Keeps a checklist line and its case in step with the files and reviews
    /// behind them. It reads what is saved and changes tracked entities: the
    /// caller saves before and after.
    /// </summary>
    public static class CaseProgress
    {
        /// <summary>
        /// Sets the status of a checklist line from its files: an accepted file
        /// fulfils it, a file waiting for review makes it submitted, otherwise
        /// it is open again. A cancelled line stays cancelled.
        /// </summary>
        public static async Task RefreshRequestAsync(
            ITaxServicesDbContext context,
            DocumentRequest request,
            CancellationToken cancellationToken = default)
        {
            if (request.Status == DocumentRequestStatus.Cancelled)
                return;

            var reviews = await context.Documents
                .Where(d =>
                    d.DocumentRequestId == request.Id &&
                    d.TenantId == request.TenantId)
                .Select(d => d.ReviewStatus)
                .ToListAsync(cancellationToken);

            if (reviews.Contains(DocumentReviewStatus.Accepted))
            {
                request.Status = DocumentRequestStatus.Fulfilled;
                request.FulfilledAt ??= DateTime.UtcNow;
            }
            else
            {
                request.Status = reviews.Contains(DocumentReviewStatus.Pending)
                    ? DocumentRequestStatus.Submitted
                    : DocumentRequestStatus.Open;
                request.FulfilledAt = null;
            }
        }

        /// <summary>
        /// A case with checklist lines still open waits for the client; once
        /// the client has answered every line, it goes back to In progress.
        /// Returns the case when its status changed, else null.
        /// </summary>
        public static async Task<TaxCase?> RefreshCaseAsync(
            ITaxServicesDbContext context,
            Guid taxCaseId,
            Guid tenantId,
            CancellationToken cancellationToken = default)
        {
            var taxCase = await context.TaxCases
                .FirstOrDefaultAsync(
                    x => x.Id == taxCaseId && x.TenantId == tenantId,
                    cancellationToken);

            if (taxCase == null)
                return null;

            var statuses = await context.DocumentRequests
                .Where(r => r.TaxCaseId == taxCaseId && r.TenantId == tenantId)
                .Select(r => r.Status)
                .ToListAsync(cancellationToken);

            var anyOpen = statuses.Contains(DocumentRequestStatus.Open);
            var before = taxCase.Status;

            if (anyOpen &&
                (before == CaseStatus.Open || before == CaseStatus.InProgress))
            {
                taxCase.Status = CaseStatus.WaitingForClient;
            }
            else if (!anyOpen &&
                     before == CaseStatus.WaitingForClient &&
                     statuses.Count > 0)
            {
                taxCase.Status = CaseStatus.InProgress;
            }

            return taxCase.Status != before ? taxCase : null;
        }
    }
}
