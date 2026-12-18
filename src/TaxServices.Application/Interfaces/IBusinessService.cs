using TaxServices.Application.DTOs.Businesses;

namespace TaxServices.Application.Interfaces
{
    public interface IBusinessService
    {
        Task<IEnumerable<ClientBusinessResponse>> GetByClientAsync(Guid clientId, CancellationToken cancellationToken = default);
        Task<IEnumerable<ClientBusinessResponse>> GetMineAsync(string userId, CancellationToken cancellationToken = default);
        Task<ClientBusinessResponse> AddToClientAsync(Guid clientId, AddClientBusinessRequest request, CancellationToken cancellationToken = default);
        Task<ClientBusinessResponse> UpdateAsync(Guid clientId, Guid businessId, BusinessDetailsRequest request, CancellationToken cancellationToken = default);
        Task EndRelationshipAsync(Guid clientId, Guid businessId, CancellationToken cancellationToken = default);
    }
}
