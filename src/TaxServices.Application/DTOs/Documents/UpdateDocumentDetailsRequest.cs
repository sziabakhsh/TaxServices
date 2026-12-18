using System.ComponentModel.DataAnnotations;
using TaxServices.Domain.Documents;

namespace TaxServices.Application.DTOs.Documents
{
    public class UpdateDocumentDetailsRequest
    {
        public DocumentCategory Category { get; set; }

        /// <summary>
        /// Ignored when the document is in a tax case.
        /// </summary>
        [Range(2000, 2100)]
        public int? TaxYear { get; set; }
    }
}
