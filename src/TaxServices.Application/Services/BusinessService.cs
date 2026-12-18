using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using TaxServices.Application.DTOs.Businesses;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Clients;

namespace TaxServices.Application.Services
{
    /// <summary>
    /// The businesses of a client (owner, director, partner...), so that a
    /// tax case can be the work of a business.
    /// </summary>
    public partial class BusinessService : IBusinessService
    {
        private readonly ITaxServicesDbContext _context;
        private readonly ITenantContext _tenantContext;

        public BusinessService(ITaxServicesDbContext context, ITenantContext tenantContext)
        {
            _context = context;
            _tenantContext = tenantContext;
        }

        public async Task<IEnumerable<ClientBusinessResponse>> GetByClientAsync(Guid clientId, CancellationToken cancellationToken = default)
        {
            await EnsureClientAsync(clientId, cancellationToken);
            return await Query(clientId).ToListAsync(cancellationToken);
        }

        public async Task<IEnumerable<ClientBusinessResponse>> GetMineAsync(string userId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var clientId = await _context.Clients
                .AsNoTracking()
                .Where(c => c.UserId == userId && c.TenantId == tenantId)
                .Select(c => (Guid?)c.Id)
                .FirstOrDefaultAsync(cancellationToken);

            if (clientId == null)
                return [];

            return await Query(clientId.Value)
                .Where(x => x.EndDate == null)
                .ToListAsync(cancellationToken);
        }

        public async Task<ClientBusinessResponse> AddToClientAsync(Guid clientId, AddClientBusinessRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;
            await EnsureClientAsync(clientId, cancellationToken);

            var businessNumber = NormalizeBusinessNumber(request.BusinessNumber);

            // A business several clients share (partners, directors) is kept once.
            var business = await _context.Businesses
                .FirstOrDefaultAsync(
                    b => b.TenantId == tenantId && b.BusinessNumber == businessNumber,
                    cancellationToken);

            if (business == null)
            {
                business = new Business
                {
                    Id = Guid.NewGuid(),
                    TenantId = tenantId,
                    BusinessNumber = businessNumber
                };
                Apply(business, request);
                _context.Businesses.Add(business);
            }
            else
            {
                var alreadyLinked = await _context.ClientBusinessRelationships
                    .AnyAsync(
                        r => r.TenantId == tenantId &&
                             r.ClientId == clientId &&
                             r.BusinessId == business.Id &&
                             r.EndDate == null,
                        cancellationToken);

                if (alreadyLinked)
                    throw new InvalidOperationException(
                        "This business is already linked to the client.");
            }

            _context.ClientBusinessRelationships.Add(new ClientBusinessRelationship
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ClientId = clientId,
                BusinessId = business.Id,
                RelationshipType = request.RelationshipType,
                StartDate = DateTime.UtcNow
            });

            await _context.SaveChangesAsync(cancellationToken);

            return await Query(clientId)
                .FirstAsync(x => x.BusinessId == business.Id && x.EndDate == null, cancellationToken);
        }

        public async Task<ClientBusinessResponse> UpdateAsync(Guid clientId, Guid businessId, BusinessDetailsRequest request, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var isLinked = await _context.ClientBusinessRelationships
                .AnyAsync(
                    r => r.TenantId == tenantId && r.ClientId == clientId && r.BusinessId == businessId,
                    cancellationToken);

            if (!isLinked)
                throw new KeyNotFoundException("Business not found for this client.");

            var business = await _context.Businesses
                .FirstAsync(b => b.Id == businessId && b.TenantId == tenantId, cancellationToken);

            var businessNumber = NormalizeBusinessNumber(request.BusinessNumber);

            var numberTaken = await _context.Businesses
                .AnyAsync(
                    b => b.TenantId == tenantId && b.BusinessNumber == businessNumber && b.Id != businessId,
                    cancellationToken);

            if (numberTaken)
                throw new InvalidOperationException(
                    "Another business already has this business number.");

            business.BusinessNumber = businessNumber;
            Apply(business, request);

            await _context.SaveChangesAsync(cancellationToken);

            return await Query(clientId)
                .Where(x => x.BusinessId == businessId)
                .OrderBy(x => x.EndDate.HasValue)
                .FirstAsync(cancellationToken);
        }

        public async Task EndRelationshipAsync(Guid clientId, Guid businessId, CancellationToken cancellationToken = default)
        {
            var tenantId = _tenantContext.TenantId;

            var relationship = await _context.ClientBusinessRelationships
                .FirstOrDefaultAsync(
                    r => r.TenantId == tenantId &&
                         r.ClientId == clientId &&
                         r.BusinessId == businessId &&
                         r.EndDate == null,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Business not found for this client.");

            relationship.EndDate = DateTime.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);
        }

        /// <summary>
        /// Keeps the 9-digit CRA business number, with its program account
        /// (two letters, four digits) when given, without spaces.
        /// </summary>
        public static string NormalizeBusinessNumber(string value)
        {
            var normalized = (value ?? string.Empty)
                .Replace(" ", string.Empty)
                .Replace("-", string.Empty)
                .ToUpperInvariant();

            if (!BusinessNumberPattern().IsMatch(normalized))
                throw new ArgumentException(
                    "The business number must be 9 digits, optionally followed by a program account such as RC0001.");

            return normalized;
        }

        [GeneratedRegex("^[0-9]{9}([A-Z]{2}[0-9]{4})?$")]
        private static partial Regex BusinessNumberPattern();

        private static void Apply(Business business, BusinessDetailsRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.LegalName))
                throw new ArgumentException("Legal name is required.");

            business.LegalName = request.LegalName.Trim();
            business.Email = request.Email?.Trim() ?? string.Empty;
            business.PhoneNumber = request.PhoneNumber?.Trim() ?? string.Empty;
            business.Address = request.Address?.Trim() ?? string.Empty;
        }

        private async Task EnsureClientAsync(Guid clientId, CancellationToken cancellationToken)
        {
            var tenantId = _tenantContext.TenantId;

            var exists = await _context.Clients
                .AsNoTracking()
                .AnyAsync(c => c.Id == clientId && c.TenantId == tenantId, cancellationToken);

            if (!exists)
                throw new KeyNotFoundException("Client not found.");
        }

        private IQueryable<ClientBusinessResponse> Query(Guid clientId)
        {
            var tenantId = _tenantContext.TenantId;

            return _context.ClientBusinessRelationships
                .AsNoTracking()
                .Where(r => r.TenantId == tenantId && r.ClientId == clientId)
                .OrderBy(r => r.Business.LegalName)
                .Select(r => new ClientBusinessResponse
                {
                    RelationshipId = r.Id,
                    BusinessId = r.BusinessId,
                    ClientId = r.ClientId,
                    LegalName = r.Business.LegalName,
                    BusinessNumber = r.Business.BusinessNumber,
                    Email = r.Business.Email,
                    PhoneNumber = r.Business.PhoneNumber,
                    Address = r.Business.Address,
                    RelationshipType = r.RelationshipType,
                    StartDate = r.StartDate,
                    EndDate = r.EndDate,
                    IsActive = r.EndDate == null
                });
        }
    }
}
