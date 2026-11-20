using Microsoft.EntityFrameworkCore;
using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Admin;
using TaxServices.Application.DTOs.Clients;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Admin;
using TaxServices.Domain.Clients;

namespace TaxServices.Application.Services
{
    public class ContactUsService : IContactUsService
    {

        private readonly ITaxServicesDbContext _context;
        private readonly ITenantContext _tenantContext;

        public ContactUsService(ITaxServicesDbContext context, ITenantContext tenantContext)
        {
            _context = context;
            _tenantContext = tenantContext;
        }

        public async Task<ContactUsDto> CreateContactUsAsync(CreateContactUsRequest request, CancellationToken cancellationToken)
        {
            var tenantId = _tenantContext.TenantId;

            var contactUs = new ContactUs
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                FirstName = request.FirstName,
                LastName = request.LastName,
                Email = request.Email,
                PhoneNumber = request.PhoneNumber ?? "",
                Message = request.Message,
                Status = ContactUsStatus.New,
                CreatedAt = DateTime.UtcNow
            };

            _context.ContactUs.Add(contactUs);
            await _context.SaveChangesAsync(cancellationToken);
            return await this.GetByIdAsync(contactUs.Id, cancellationToken) ??
                throw new InvalidOperationException("Unable to load the created message."); ;
        }

        public async Task<Guid> DeleteAsync(Guid id, CancellationToken cancellationToken)
        {
            var contactUs = await _context.ContactUs.FindAsync(id, cancellationToken);
            if (contactUs == null)
            {
                throw new InvalidOperationException("Contact message not found.");
            }

            _context.ContactUs.Remove(contactUs);
            await _context.SaveChangesAsync(cancellationToken);
            return contactUs.Id;
        }

        public async Task<PagedResult<ContactUsDto>> GetAllAsync(PaginationQueryParameters parameters, CancellationToken cancellationToken)
        {
            var tenantId = _tenantContext.TenantId;

            var query = _context.ContactUs
                .AsNoTracking()
                .Where(c => c.TenantId == tenantId);


            var totalCount =
                await query.CountAsync(cancellationToken);

            var ContactUsDtoList = query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .Select(MapToDto)
                .ToList();

            return new PagedResult<ContactUsDto>
            {
                Items = ContactUsDtoList,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize,
                TotalCount = totalCount
            };
        }

        public async Task<ContactUsDto> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            var contactUs = await _context.ContactUs.FindAsync(id, cancellationToken);
            if (contactUs == null)
            {
                throw new InvalidOperationException("Contact message not found.");
            }

            return MapToDto(contactUs);
        }

        public async Task<ContactUsDto> UpdateStatusAsync(Guid id, ContactUsStatus newStatus, CancellationToken cancellationToken)
        {
            var contactUs = await _context.ContactUs.FindAsync(id, cancellationToken);
            if (contactUs == null)
            {
                throw new InvalidOperationException("Contact message not found.");
            }

            contactUs.Status = newStatus;
            await _context.SaveChangesAsync(cancellationToken);
            return MapToDto(contactUs);
        }

        private ContactUsDto MapToDto(ContactUs contactUs)
        {
            return new ContactUsDto
            {
                Id = contactUs.Id,
                FirstName = contactUs.FirstName,
                LastName = contactUs.LastName,
                Email = contactUs.Email,
                PhoneNumber = contactUs.PhoneNumber,
                Message = contactUs.Message,
                CreatedAt = contactUs.CreatedAt,
                Status = contactUs.Status,
                TenantId = contactUs.TenantId
            };
        }
    }
}
