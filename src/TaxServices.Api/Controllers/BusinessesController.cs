using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaxServices.Application.DTOs.Businesses;
using TaxServices.Application.Interfaces;

namespace TaxServices.Api.Controllers
{
    /// <summary>
    /// The businesses of a client, for corporate work.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/clients")]
    public class BusinessesController : ControllerBase
    {
        private readonly IBusinessService _businessService;

        public BusinessesController(IBusinessService businessService)
        {
            _businessService = businessService;
        }

        [HttpGet("{clientId:guid}/businesses")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<IEnumerable<ClientBusinessResponse>>> GetByClient(Guid clientId, CancellationToken cancellationToken)
        {
            return Ok(await _businessService.GetByClientAsync(clientId, cancellationToken));
        }

        [HttpPost("{clientId:guid}/businesses")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<ClientBusinessResponse>> Add(Guid clientId, AddClientBusinessRequest request, CancellationToken cancellationToken)
        {
            return Ok(await _businessService.AddToClientAsync(clientId, request, cancellationToken));
        }

        [HttpPut("{clientId:guid}/businesses/{businessId:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<ClientBusinessResponse>> Update(Guid clientId, Guid businessId, BusinessDetailsRequest request, CancellationToken cancellationToken)
        {
            return Ok(await _businessService.UpdateAsync(clientId, businessId, request, cancellationToken));
        }

        [HttpPost("{clientId:guid}/businesses/{businessId:guid}/end")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> End(Guid clientId, Guid businessId, CancellationToken cancellationToken)
        {
            await _businessService.EndRelationshipAsync(clientId, businessId, cancellationToken);
            return NoContent();
        }

        [HttpGet("me/businesses")]
        [Authorize(Roles = "Client")]
        public async Task<ActionResult<IEnumerable<ClientBusinessResponse>>> GetMine(CancellationToken cancellationToken)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            return Ok(await _businessService.GetMineAsync(userId, cancellationToken));
        }
    }
}
