using System.Net;
using Microsoft.EntityFrameworkCore;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.Services
{
    /// <summary>
    /// The emails of the case and document workflow. Each one is added to the
    /// outbox (Notifications) and saved by the caller with its change.
    /// </summary>
    public class CaseNotifier
    {
        private readonly ITaxServicesDbContext _context;
        private readonly INotificationService _notificationService;

        public CaseNotifier(
            ITaxServicesDbContext context,
            INotificationService notificationService)
        {
            _context = context;
            _notificationService = notificationService;
        }

        /// <summary>
        /// Tells the client when their case is opened, needs documents from
        /// them, or is completed. Other moves are staff's business.
        /// </summary>
        public async Task CaseStatusChangedAsync(TaxCase taxCase, CancellationToken cancellationToken = default)
        {
            var (subject, message) = taxCase.Status switch
            {
                CaseStatus.Open => (
                    "Your tax file is open",
                    "We have opened your file and will start working on it."),
                CaseStatus.WaitingForClient => (
                    "We need documents from you",
                    "We need some documents from you to continue. The list is in your file in the client portal."),
                CaseStatus.Completed => (
                    "Your tax file is complete",
                    "We have completed your file. The final documents are in the client portal."),
                _ => (null, null)
            };

            if (subject == null)
                return;

            var info = await GetCaseInfoAsync(taxCase.Id, taxCase.TenantId, cancellationToken);

            if (info == null || string.IsNullOrWhiteSpace(info.ClientEmail))
                return;

            await _notificationService.AddEmailAsync(
                tenantId: taxCase.TenantId,
                eventKey: $"case-status:{taxCase.Id}:{taxCase.Status}:{Guid.NewGuid():N}",
                type: "TaxCaseStatusChanged",
                recipientEmail: info.ClientEmail,
                subject: $"{subject}: {info.ServiceName} {info.TaxYear}",
                htmlBody: Paragraph($"Hello {info.ClientFirstName},") +
                          Paragraph($"{info.ServiceName}, tax year {info.TaxYear}: {message}") +
                          Paragraph("Please sign in to your client portal for details."),
                clientId: info.ClientId,
                cancellationToken: cancellationToken);
        }

        /// <summary>
        /// Tells the client that a file they sent was not accepted, and why.
        /// </summary>
        public async Task DocumentRejectedAsync(Document document, CancellationToken cancellationToken = default)
        {
            var client = await _context.Clients
                .AsNoTracking()
                .Where(c => c.Id == document.ClientId && c.TenantId == document.TenantId)
                .Select(c => new { c.Email, c.FirstName })
                .FirstOrDefaultAsync(cancellationToken);

            if (client == null || string.IsNullOrWhiteSpace(client.Email))
                return;

            await _notificationService.AddEmailAsync(
                tenantId: document.TenantId,
                eventKey: $"document-rejected:{document.Id}:{Guid.NewGuid():N}",
                type: "DocumentRejected",
                recipientEmail: client.Email,
                subject: "Please send this document again",
                htmlBody: Paragraph($"Hello {client.FirstName},") +
                          Paragraph($"We could not use the file \"{document.OriginalFileName}\" that you sent.") +
                          Paragraph($"Reason: {document.ReviewNote}") +
                          Paragraph("Please sign in to your client portal and upload it again."),
                clientId: document.ClientId,
                cancellationToken: cancellationToken);
        }

        /// <summary>
        /// Tells the employee assigned to the case that the client sent a file.
        /// </summary>
        public async Task ClientUploadedAsync(Document document, CancellationToken cancellationToken = default)
        {
            if (!document.TaxCaseId.HasValue)
                return;

            var info = await GetCaseInfoAsync(document.TaxCaseId.Value, document.TenantId, cancellationToken);

            if (info == null || string.IsNullOrWhiteSpace(info.EmployeeEmail))
                return;

            await _notificationService.AddEmailAsync(
                tenantId: document.TenantId,
                eventKey: $"document-uploaded:{document.Id}",
                type: "ClientDocumentUploaded",
                recipientEmail: info.EmployeeEmail,
                subject: $"New document from {info.ClientFirstName} {info.ClientLastName}",
                htmlBody: Paragraph($"{info.ClientFirstName} {info.ClientLastName} sent \"{document.OriginalFileName}\" " +
                                    $"for {info.ServiceName} {info.TaxYear}.") +
                          Paragraph("It is waiting for your review in the staff portal."),
                clientId: document.ClientId,
                cancellationToken: cancellationToken);
        }

        private static string Paragraph(string text) =>
            $"<p>{WebUtility.HtmlEncode(text)}</p>";

        private Task<CaseInfo?> GetCaseInfoAsync(Guid taxCaseId, Guid tenantId, CancellationToken cancellationToken) =>
            _context.TaxCases
                .AsNoTracking()
                .Where(x => x.Id == taxCaseId && x.TenantId == tenantId)
                .Select(x => new CaseInfo
                {
                    ClientId = x.ClientId,
                    ClientEmail = x.Client.Email,
                    ClientFirstName = x.Client.FirstName,
                    ClientLastName = x.Client.LastName,
                    ServiceName = x.Service.Name,
                    TaxYear = x.TaxYear,
                    EmployeeEmail = x.Employee != null && x.Employee.IsActive ? x.Employee.Email : null
                })
                .FirstOrDefaultAsync(cancellationToken);

        private sealed class CaseInfo
        {
            public Guid ClientId { get; init; }
            public string ClientEmail { get; init; } = string.Empty;
            public string ClientFirstName { get; init; } = string.Empty;
            public string ClientLastName { get; init; } = string.Empty;
            public string ServiceName { get; init; } = string.Empty;
            public int TaxYear { get; init; }
            public string? EmployeeEmail { get; init; }
        }
    }
}
