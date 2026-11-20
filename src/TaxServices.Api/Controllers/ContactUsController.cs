using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaxServices.Application.Common.Pagination;
using TaxServices.Application.DTOs.Admin;
using TaxServices.Application.Interfaces;

namespace TaxServices.Api.Controllers
{

    [ApiController]
    [Route("api/[controller]")]
    public class ContactUsController : ControllerBase
    {
        private readonly IContactUsService _contactUsService;

        public ContactUsController(IContactUsService contactUsService)
        {
            _contactUsService = contactUsService;
        }

        [HttpPost]
        public async Task<ActionResult<ContactUsDto>> Create([FromBody] CreateContactUsRequest request, CancellationToken cancellationToken)
        {
            var contactUs = await _contactUsService.CreateContactUsAsync(request, cancellationToken);
            return Ok(contactUs);
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<IEnumerable<ContactUsDto>>> GetAll([FromQuery] PaginationQueryParameters parameters, CancellationToken cancellationToken)
        {
            var contactUsList = await _contactUsService.GetAllAsync(parameters,cancellationToken);
            return Ok(contactUsList);
        }
    }
}
