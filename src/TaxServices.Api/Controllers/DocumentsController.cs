using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Documents;

namespace TaxServices.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class DocumentsController : ControllerBase
    {
        private readonly IDocumentService _documentService;
        private readonly IClientService _clientService;

        public DocumentsController(IDocumentService documentService, IClientService clientService)
        {
            _documentService = documentService;
            _clientService = clientService;
        }

        [Authorize(Roles = "Admin,Employee")]
        [Consumes("multipart/form-data")]
        [HttpPost("upload")]
        public async Task<ActionResult<DocumentResponse>> Upload(
            Guid clientId,
            Guid? taxCaseId,
            IFormFile file,
            CancellationToken cancellationToken,
            DocumentCategory category = DocumentCategory.Other,
            int? taxYear = null,
            bool isVisibleToClient = true,
            Guid? documentRequestId = null)
        {
            await using var stream = file.OpenReadStream();

            var request = new UploadDocumentRequest
            {
                ClientId = clientId,
                TaxCaseId = taxCaseId,
                DocumentRequestId = documentRequestId,
                FileName = file.FileName,
                ContentType = file.ContentType,
                FileSize = file.Length,
                Content = stream,
                Category = category,
                TaxYear = taxYear,
                Source = DocumentSource.Staff,
                UploadedByUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value,
                IsVisibleToClient = isVisibleToClient
            };

            var document = await _documentService.UploadAsync(request, cancellationToken);

            return CreatedAtAction(
                nameof(GetById),
                new { id = document.Id },
                document);
        }

        [HttpGet("{id:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentResponse>> GetById(Guid id, CancellationToken cancellationToken)
        {
            var document = await _documentService.GetByIdAsync(id, cancellationToken);

            if (document == null)
                return NotFound();

            return Ok(document);
        }

        [HttpGet("client/{clientId:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<IEnumerable<DocumentResponse>>> GetByClient(Guid clientId, CancellationToken cancellationToken)
        {
            var documents = await _documentService.GetByClientAsync(clientId, cancellationToken);

            return Ok(documents);
        }

        [HttpGet("case/{taxCaseId:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<IEnumerable<DocumentResponse>>> GetByTaxCase(Guid taxCaseId, CancellationToken cancellationToken)
        {
            var documents = await _documentService.GetByTaxCaseAsync(taxCaseId, cancellationToken);

            return Ok(documents);
        }

        [HttpGet("{id:guid}/download")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Download(Guid id, CancellationToken cancellationToken)
        {
            var document = await _documentService.GetByIdAsync(id, cancellationToken);

            if (document == null)
                return NotFound();

            var stream = await _documentService.DownloadAsync(id, cancellationToken);

            if (stream == null)
                return NotFound();

            return File(
                stream,
                document.ContentType,
                document.FileName);
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
        {
            var document = await _documentService.GetByIdAsync(id, cancellationToken);

            if (document == null)
                return NotFound();

            await _documentService.DeleteAsync(id, cancellationToken);

            return NoContent();
        }
        
        [Authorize(Roles = "Client")]
        [Consumes("multipart/form-data")]
        [HttpPost("mine/upload")]
        public async Task<ActionResult<DocumentResponse>> UploadMine(
            Guid? taxCaseId,
            IFormFile file,
            CancellationToken cancellationToken,
            DocumentCategory category = DocumentCategory.Other,
            int? taxYear = null,
            Guid? documentRequestId = null)
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            var client = await _clientService.GetCurrentAsync(userId, cancellationToken);

            if (client == null)
                return NotFound("Client profile was not found.");

            await using var stream = file.OpenReadStream();

            var request = new UploadDocumentRequest
            {
                ClientId = client.Id,
                TaxCaseId = taxCaseId,
                DocumentRequestId = documentRequestId,
                FileName = file.FileName,
                ContentType = file.ContentType,
                FileSize = file.Length,
                Content = stream,
                Category = category,
                TaxYear = taxYear,
                Source = DocumentSource.Client,
                UploadedByUserId = userId,
                IsVisibleToClient = true
            };

            var document = await _documentService.UploadAsync(
                request,
                cancellationToken);

            return CreatedAtAction(
                nameof(GetById),
                new { id = document.Id },
                document);
        }

        [Authorize(Roles = "Client")]
        [HttpGet("mine")]
        public async Task<ActionResult<IEnumerable<DocumentResponse>>> GetMine(CancellationToken cancellationToken)
        {
            var userId = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            var client = await _clientService.GetCurrentAsync(
                userId,
                cancellationToken);

            if (client == null)
                return NotFound("Client profile was not found.");

            var documents = await _documentService.GetVisibleToClientAsync(
                client.Id,
                cancellationToken);

            return Ok(documents);
        }

        [Authorize(Roles = "Client")]
        [HttpGet("mine/{id:guid}/download")]
        public async Task<IActionResult> DownloadMine(Guid id, CancellationToken cancellationToken)
        {
            var userId = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            var client = await _clientService.GetCurrentAsync(
                userId,
                cancellationToken);

            if (client == null)
                return NotFound("Client profile was not found.");

            var document = await _documentService.GetVisibleToClientByIdAsync(
                client.Id,
                id,
                cancellationToken);

            if (document == null)
                return NotFound();

            var stream = await _documentService.DownloadAsync(
                id,
                cancellationToken);

            if (stream == null)
                return NotFound();

            return File(
                stream,
                document.ContentType,
                document.FileName);
        }

        [Authorize(Roles = "Client")]
        [HttpDelete("mine/{id:guid}")]
        public async Task<IActionResult> DeleteMine(Guid id, CancellationToken cancellationToken)
        {
            var userId = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            var client = await _clientService.GetCurrentAsync(userId, cancellationToken);

            if (client == null)
                return NotFound("Client profile was not found.");

            await _documentService.DeleteMineAsync(client.Id, id, cancellationToken);

            return NoContent();
        }

        [Authorize(Roles = "Client")]
        [HttpPut("mine/{id:guid}/details")]
        public async Task<ActionResult<DocumentResponse>> UpdateMineDetails(Guid id, UpdateDocumentDetailsRequest request, CancellationToken cancellationToken)
        {
            var userId = User.FindFirst(
                System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized();

            var client = await _clientService.GetCurrentAsync(userId, cancellationToken);

            if (client == null)
                return NotFound("Client profile was not found.");

            var document = await _documentService.UpdateMineDetailsAsync(client.Id, id, request, cancellationToken);

            return Ok(document);
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<PagedResult<DocumentResponse>>> GetAll([FromQuery] DocumentQueryParameters parameters, CancellationToken cancellationToken)
        {
            var documents = await _documentService.GetAllAsync(
                parameters,
                cancellationToken);

            return Ok(documents);
        }

        [HttpPut("{id:guid}/case")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> AssignToCase(Guid id, [FromBody] AssignDocumentToCaseRequest request, CancellationToken cancellationToken)
        {
            await _documentService.AssignToCaseAsync(id, request.TaxCaseId, cancellationToken);

            return NoContent();
        }

        [HttpPut("{id:guid}/visibility")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentResponse>> UpdateVisibility(Guid id, [FromBody] UpdateDocumentVisibilityRequest request, CancellationToken cancellationToken)
        {
            var document = await _documentService.UpdateVisibilityAsync(id, request.IsVisibleToClient, cancellationToken);

            return Ok(document);
        }

        [HttpPut("{id:guid}/review")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentResponse>> Review(Guid id, [FromBody] ReviewDocumentRequest request, CancellationToken cancellationToken)
        {
            var document = await _documentService.ReviewAsync(id, request, cancellationToken);

            return Ok(document);
        }

        [HttpPut("{id:guid}/details")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<DocumentResponse>> UpdateDetails(Guid id, [FromBody] UpdateDocumentDetailsRequest request, CancellationToken cancellationToken)
        {
            var document = await _documentService.UpdateDetailsAsync(id, request, cancellationToken);

            return Ok(document);
        }
    }
}
