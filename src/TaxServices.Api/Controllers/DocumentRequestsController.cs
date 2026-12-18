using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaxServices.Application.DTOs.DocumentRequests;
using TaxServices.Application.Interfaces;

namespace TaxServices.Api.Controllers
{
    /// <summary>
    /// The checklist of documents staff needs from the client for a tax case.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/document-requests")]
    public class DocumentRequestsController : ControllerBase
    {
        private readonly IDocumentRequestService _documentRequestService;

        public DocumentRequestsController(IDocumentRequestService documentRequestService)
        {
            _documentRequestService = documentRequestService;
        }

        [HttpGet("case/{taxCaseId:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<IEnumerable<DocumentRequestResponse>>> GetByTaxCase(Guid taxCaseId, CancellationToken cancellationToken)
        {
            return Ok(await _documentRequestService.GetByTaxCaseAsync(taxCaseId, cancellationToken));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentRequestResponse>> Create(CreateDocumentRequestRequest request, CancellationToken cancellationToken)
        {
            var created = await _documentRequestService.CreateAsync(
                request,
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                cancellationToken);

            return Ok(created);
        }

        [HttpPost("{id:guid}/cancel")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentRequestResponse>> Cancel(Guid id, CancellationToken cancellationToken)
        {
            return Ok(await _documentRequestService.CancelAsync(id, cancellationToken));
        }

        [HttpGet("mine/case/{taxCaseId:guid}")]
        [Authorize(Roles = "Client")]
        public async Task<ActionResult<IEnumerable<DocumentRequestResponse>>> GetMineByTaxCase(Guid taxCaseId, CancellationToken cancellationToken)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            return Ok(await _documentRequestService.GetMineByTaxCaseAsync(userId, taxCaseId, cancellationToken));
        }
    }
}
