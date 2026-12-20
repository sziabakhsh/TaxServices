using Microsoft.EntityFrameworkCore;
using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Cases;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.Services
{
    public class TaxCaseService : ITaxCaseService
    {
        private readonly ITaxServicesDbContext _context;
        private readonly ITenantContext _tenantContext;
        private readonly CaseNotifier _caseNotifier;

        public TaxCaseService(ITaxServicesDbContext context, ITenantContext tenantContext, CaseNotifier caseNotifier)
        {
            _caseNotifier = caseNotifier;
            _context = context;
            _tenantContext = tenantContext;
        }

        public async Task<PagedResult<TaxCaseResponse>> GetAllAsync(TaxCaseQueryParameters parameters, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var query = _context.TaxCases
                .AsNoTracking()
                .Where(x => x.TenantId == tenantId);

            if (!string.IsNullOrWhiteSpace(parameters.Status))
            {
                query = parameters.Status switch
                {
                    "open" => query.Where(x =>
                        x.Status == CaseStatus.Open ||
                        x.Status == CaseStatus.InProgress),

                    "waitingForClient" => query.Where(x =>
                        x.Status == CaseStatus.WaitingForClient),

                    _ => query
                };
            }

            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var search = parameters.Search.Trim();

                var isTaxYear =
                    int.TryParse(search, out var taxYear);

                query = query.Where(x =>
                    x.Client.FirstName.Contains(search) ||
                    x.Client.LastName.Contains(search) ||
                    (x.Client.FirstName + " " + x.Client.LastName)
                        .Contains(search) ||
                    x.Service.Name.Contains(search) ||
                    (x.Business != null && x.Business.LegalName.Contains(search)) ||
                    x.Description.Contains(search) ||
                    (isTaxYear && x.TaxYear == taxYear));
            }

            var totalCount =
                await query.CountAsync(cancellationToken);

            var items = await query
                .OrderByDescending(x => x.OpenedAt)
                .Skip(
                    (parameters.PageNumber - 1) *
                    parameters.PageSize)
                .Take(parameters.PageSize)
                .Select(x => new TaxCaseResponse
                {
                    Id = x.Id,
                    ClientId = x.ClientId,
                    ClientName =
                        x.Client.FirstName + " " +
                        x.Client.LastName,
                    ServiceId = x.ServiceId,
                    ServiceName = x.Service.Name,
                    EmployeeId = x.EmployeeId,
                    BusinessId = x.BusinessId,
                    BusinessName = x.Business != null ? x.Business.LegalName : null,
                    TaxYear = x.TaxYear,
                    Status = x.Status,
                    Description = x.Description,
                    OpenedAt = x.OpenedAt,
                    ClosedAt = x.ClosedAt
                })
                .ToListAsync(cancellationToken);

            return new PagedResult<TaxCaseResponse>
            {
                Items = items,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize,
                TotalCount = totalCount
            };
        }

        public async Task<TaxCaseResponse?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            return await _context.TaxCases
                .AsNoTracking()
                .Where(x =>
                    x.Id == id &&
                    x.TenantId == tenantId)
                .Select(x => new TaxCaseResponse
                {
                    Id = x.Id,
                    ClientId = x.ClientId,
                    ClientName =
                        x.Client.FirstName + " " +
                        x.Client.LastName,
                    ServiceId = x.ServiceId,
                    ServiceName = x.Service.Name,
                    EmployeeId = x.EmployeeId,
                    BusinessId = x.BusinessId,
                    BusinessName = x.Business != null ? x.Business.LegalName : null,
                    TaxYear = x.TaxYear,
                    Status = x.Status,
                    Description = x.Description,
                    OpenedAt = x.OpenedAt,
                    ClosedAt = x.ClosedAt
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<TaxCaseResponse> CreateAsync(CreateTaxCaseRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var clientExists = await _context.Clients
                .AnyAsync(
                    x =>
                        x.Id == request.ClientId &&
                        x.TenantId == tenantId,
                    cancellationToken);

            if (!clientExists)
                throw new KeyNotFoundException(
                    "Client not found.");

            var serviceExists = await _context.Services
                .AnyAsync(
                    x =>
                        x.Id == request.ServiceId &&
                        x.TenantId == tenantId &&
                        x.IsActive,
                    cancellationToken);

            if (!serviceExists)
            {
                throw new KeyNotFoundException(
                    "Active service not found.");
            }

            if (request.EmployeeId.HasValue)
            {
                var employeeExists = await _context.Employees
                    .AnyAsync(
                        x =>
                            x.Id == request.EmployeeId.Value &&
                            x.TenantId == tenantId &&
                            x.IsActive,
                        cancellationToken);

                if (!employeeExists)
                {
                    throw new KeyNotFoundException(
                        "Active employee not found.");
                }
            }

            await EnsureBusinessOfClientAsync(
                request.BusinessId,
                request.ClientId,
                cancellationToken);

            await EnsureNoDuplicateAsync(
                excludeId: null,
                request.ClientId,
                request.ServiceId,
                request.BusinessId,
                request.TaxYear,
                cancellationToken);

            var taxCase = new TaxCase
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ClientId = request.ClientId,
                ServiceId = request.ServiceId,
                EmployeeId = request.EmployeeId,
                BusinessId = request.BusinessId,
                TaxYear = request.TaxYear,
                Status = CaseStatus.Draft,
                Description = request.Description,
                OpenedAt = DateTime.UtcNow
            };

            _context.TaxCases.Add(taxCase);

            await _context.SaveChangesAsync(
                cancellationToken);

            return await GetByIdAsync(
                       taxCase.Id,
                       cancellationToken)
                   ?? throw new InvalidOperationException(
                       "Unable to load the created tax case.");
        }

        public async Task<TaxCaseResponse> UpdateAsync(Guid id, UpdateTaxCaseRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var taxCase = await _context.TaxCases
                .FirstOrDefaultAsync(
                    x =>
                        x.Id == id &&
                        x.TenantId == tenantId,
                    cancellationToken);

            if (taxCase == null)
                throw new KeyNotFoundException(
                    "Tax case not found.");

            /*
             * An existing case may continue using an inactive
             * service. We only require that the service exists
             * in the current tenant.
             */
            var serviceExists = await _context.Services
                .AnyAsync(
                    x =>
                        x.Id == request.ServiceId &&
                        x.TenantId == tenantId,
                    cancellationToken);

            if (!serviceExists)
            {
                throw new KeyNotFoundException(
                    "Service not found.");
            }

            if (request.EmployeeId.HasValue)
            {
                var employeeExists = await _context.Employees
                    .AnyAsync(
                        x =>
                            x.Id == request.EmployeeId.Value &&
                            x.TenantId == tenantId &&
                            x.IsActive,
                        cancellationToken);

                if (!employeeExists)
                {
                    throw new KeyNotFoundException(
                        "Active employee not found.");
                }
            }

            if (!TaxCaseRules.CanMove(taxCase.Status, request.Status))
            {
                throw new InvalidOperationException(
                    $"A tax case cannot move from {taxCase.Status} to {request.Status}.");
            }

            if (request.Status == CaseStatus.Completed &&
                taxCase.Status != CaseStatus.Completed)
            {
                var outstandingTitles = await _context.DocumentRequests
                    .AsNoTracking()
                    .Where(r =>
                        r.TaxCaseId == taxCase.Id &&
                        r.TenantId == tenantId &&
                        (r.Status == DocumentRequestStatus.Open ||
                         r.Status == DocumentRequestStatus.Submitted))
                    .OrderBy(r => r.CreatedAt)
                    .Select(r => r.Title)
                    .ToListAsync(cancellationToken);

                if (outstandingTitles.Count > 0)
                {
                    throw new InvalidOperationException(
                        "The case can be completed once every line in \"Documents needed\" is done. " +
                        $"Still open: {string.Join(", ", outstandingTitles)}. " +
                        "Accept their files or remove the lines.");
                }
            }

            if (taxCase.BusinessId != request.BusinessId)
            {
                await EnsureBusinessOfClientAsync(
                    request.BusinessId,
                    taxCase.ClientId,
                    cancellationToken);
            }

            if (request.Status != CaseStatus.Cancelled &&
                (taxCase.ServiceId != request.ServiceId ||
                 taxCase.TaxYear != request.TaxYear ||
                 taxCase.BusinessId != request.BusinessId ||
                 taxCase.Status == CaseStatus.Cancelled))
            {
                await EnsureNoDuplicateAsync(
                    excludeId: taxCase.Id,
                    taxCase.ClientId,
                    request.ServiceId,
                    request.BusinessId,
                    request.TaxYear,
                    cancellationToken);
            }

            if (taxCase.TaxYear != request.TaxYear)
            {
                // The documents of a case always belong to the year of the case.
                var documents = await _context.Documents
                    .Where(d =>
                        d.TaxCaseId == taxCase.Id &&
                        d.TenantId == tenantId)
                    .ToListAsync(cancellationToken);

                foreach (var document in documents)
                    document.TaxYear = request.TaxYear;
            }

            var statusChanged = taxCase.Status != request.Status;

            taxCase.ServiceId = request.ServiceId;
            taxCase.EmployeeId = request.EmployeeId;
            taxCase.BusinessId = request.BusinessId;
            taxCase.TaxYear = request.TaxYear;
            taxCase.Status = request.Status;
            taxCase.Description = request.Description;

            if (request.Status == CaseStatus.Completed ||
                request.Status == CaseStatus.Cancelled)
            {
                taxCase.ClosedAt ??= DateTime.UtcNow;
            }
            else
            {
                taxCase.ClosedAt = null;
            }

            if (statusChanged)
                await _caseNotifier.CaseStatusChangedAsync(taxCase, cancellationToken);

            await _context.SaveChangesAsync(
                cancellationToken);

            return await GetByIdAsync(
                       taxCase.Id,
                       cancellationToken)
                   ?? throw new InvalidOperationException(
                       "Unable to load the updated tax case.");
        }

        public async Task<TaxCaseResponse> CreateMineAsync(string userId, CreateMyTaxCaseRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var client = await _context.Clients
                .AsNoTracking()
                .Where(c =>
                    c.UserId == userId &&
                    c.TenantId == tenantId)
                .Select(c => new { c.Id, c.IsActive })
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw new KeyNotFoundException("Client profile not found.");

            if (!client.IsActive)
                throw new InvalidOperationException(
                    "Your client account is inactive. Please contact us.");

            if (request.TaxYear > DateTime.UtcNow.Year)
                throw new ArgumentException(
                    "The tax year cannot be in the future.");

            var serviceExists = await _context.Services
                .AnyAsync(
                    x =>
                        x.Id == request.ServiceId &&
                        x.TenantId == tenantId &&
                        x.IsActive,
                    cancellationToken);

            if (!serviceExists)
                throw new KeyNotFoundException(
                    "Active service not found.");

            await EnsureBusinessOfClientAsync(
                request.BusinessId,
                client.Id,
                cancellationToken);

            await EnsureNoDuplicateAsync(
                excludeId: null,
                client.Id,
                request.ServiceId,
                request.BusinessId,
                request.TaxYear,
                cancellationToken);

            var description = request.Description?.Trim();

            // Open, not Draft: the client sees the request at once and staff
            // find it unassigned in their case list.
            var taxCase = new TaxCase
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ClientId = client.Id,
                ServiceId = request.ServiceId,
                EmployeeId = null,
                BusinessId = request.BusinessId,
                TaxYear = request.TaxYear,
                Status = CaseStatus.Open,
                Description = string.IsNullOrWhiteSpace(description)
                    ? "Requested by the client from the portal."
                    : description,
                OpenedAt = DateTime.UtcNow
            };

            _context.TaxCases.Add(taxCase);

            await _context.SaveChangesAsync(cancellationToken);

            return await GetMineByIdAsync(userId, taxCase.Id, cancellationToken)
                   ?? throw new InvalidOperationException(
                       "Unable to load the created tax case.");
        }

        public async Task<IEnumerable<TaxCaseResponse>> GetMineAsync(string userId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var clientId = await _context.Clients
                .AsNoTracking()
                .Where(c =>
                    c.UserId == userId &&
                    c.TenantId == tenantId)
                .Select(c => (Guid?)c.Id)
                .FirstOrDefaultAsync(cancellationToken);

            if (clientId == null)
                return Enumerable.Empty<TaxCaseResponse>();

            return await _context.TaxCases
                .AsNoTracking()
                .Where(tc =>
                    tc.TenantId == tenantId &&
                    tc.ClientId == clientId.Value &&
                    tc.Status != CaseStatus.Draft)
                .OrderByDescending(x => x.TaxYear)
                .ThenByDescending(x => x.OpenedAt)
                .Select(x => new TaxCaseResponse
                {
                    Id = x.Id,
                    ClientId = x.ClientId,
                    ClientName =
                        x.Client.FirstName + " " +
                        x.Client.LastName,
                    ServiceId = x.ServiceId,
                    ServiceName = x.Service.Name,
                    EmployeeId = x.EmployeeId,
                    BusinessId = x.BusinessId,
                    BusinessName = x.Business != null ? x.Business.LegalName : null,
                    TaxYear = x.TaxYear,
                    Status = x.Status,
                    Description = x.Description,
                    OpenedAt = x.OpenedAt,
                    ClosedAt = x.ClosedAt
                })
                .ToListAsync(cancellationToken);
        }

        public async Task<TaxCaseResponse?> GetMineByIdAsync(string userId, Guid id, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            return await _context.TaxCases
                .AsNoTracking()
                .Where(x =>
                    x.Id == id &&
                    x.TenantId == tenantId &&
                    x.Client.UserId == userId &&
                    x.Status != CaseStatus.Draft)
                .Select(x => new TaxCaseResponse
                {
                    Id = x.Id,
                    ClientId = x.ClientId,
                    ClientName =
                        x.Client.FirstName + " " +
                        x.Client.LastName,
                    ServiceId = x.ServiceId,
                    ServiceName = x.Service.Name,
                    EmployeeId = x.EmployeeId,
                    BusinessId = x.BusinessId,
                    BusinessName = x.Business != null ? x.Business.LegalName : null,
                    TaxYear = x.TaxYear,
                    Status = x.Status,
                    Description = x.Description,
                    OpenedAt = x.OpenedAt,
                    ClosedAt = x.ClosedAt
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<IEnumerable<TaxCaseResponse>> GetByClientIdAsync(Guid clientId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            return await _context.TaxCases
                .AsNoTracking()
                .Where(x =>
                    x.ClientId == clientId &&
                    x.TenantId == tenantId)
                .OrderByDescending(x => x.TaxYear)
                .ThenByDescending(x => x.OpenedAt)
                .Select(x => new TaxCaseResponse
                {
                    Id = x.Id,
                    ClientId = x.ClientId,
                    ClientName =
                        x.Client.FirstName + " " +
                        x.Client.LastName,
                    ServiceId = x.ServiceId,
                    ServiceName = x.Service.Name,
                    EmployeeId = x.EmployeeId,
                    BusinessId = x.BusinessId,
                    BusinessName = x.Business != null ? x.Business.LegalName : null,
                    TaxYear = x.TaxYear,
                    Status = x.Status,
                    Description = x.Description,
                    OpenedAt = x.OpenedAt,
                    ClosedAt = x.ClosedAt
                })
                .ToListAsync(cancellationToken);
        }
    

        /// <summary>
        /// A case can be the work of a business only while the client is linked to it.
        /// </summary>
        private async Task EnsureBusinessOfClientAsync(
            Guid? businessId,
            Guid clientId,
            CancellationToken cancellationToken)
        {
            if (!businessId.HasValue)
                return;

            var tenantId = _tenantContext.TenantId;

            var linked = await _context.ClientBusinessRelationships
                .AsNoTracking()
                .AnyAsync(
                    r => r.TenantId == tenantId &&
                         r.ClientId == clientId &&
                         r.BusinessId == businessId.Value &&
                         r.EndDate == null,
                    cancellationToken);

            if (!linked)
                throw new ArgumentException("The business is not linked to this client.");
        }

        /// <summary>
        /// One client has one live case per service, business (or none) and
        /// tax year; a cancelled case does not count.
        /// </summary>
        private async Task EnsureNoDuplicateAsync(
            Guid? excludeId,
            Guid clientId,
            Guid serviceId,
            Guid? businessId,
            int taxYear,
            CancellationToken cancellationToken)
        {
            var tenantId = _tenantContext.TenantId;

            var exists = await _context.TaxCases
                .AsNoTracking()
                .AnyAsync(
                    x =>
                        x.TenantId == tenantId &&
                        x.ClientId == clientId &&
                        x.ServiceId == serviceId &&
                        x.BusinessId == businessId &&
                        x.TaxYear == taxYear &&
                        x.Status != CaseStatus.Cancelled &&
                        (excludeId == null || x.Id != excludeId),
                    cancellationToken);

            if (exists)
            {
                throw new InvalidOperationException(
                    "This client already has a tax case for this service, business and tax year.");
            }
        }
    }
}