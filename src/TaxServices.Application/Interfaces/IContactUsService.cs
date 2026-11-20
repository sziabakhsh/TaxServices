using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Admin;
using TaxServices.Domain.Admin;

namespace TaxServices.Application.Interfaces
{
    public interface IContactUsService
    {
        Task<ContactUsDto> CreateContactUsAsync(CreateContactUsRequest request, CancellationToken cancellationToken = default);
        Task<Guid> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
        Task<PagedResult<ContactUsDto>> GetAllAsync(PaginationQueryParameters parameters, CancellationToken cancellationToken = default);
        Task<ContactUsDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
        Task<ContactUsDto> UpdateStatusAsync(Guid id, ContactUsStatus newStatus, CancellationToken cancellationToken = default);
    }
}
