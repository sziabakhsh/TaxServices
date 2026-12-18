using System.ComponentModel.DataAnnotations;

namespace TaxServices.Application.DTOs.Documents
{
    public class ReviewDocumentRequest
    {
        public bool Accepted { get; set; }

        /// <summary>
        /// Required when the document is rejected: the client reads it.
        /// </summary>
        [MaxLength(1000)]
        public string? Note { get; set; }
    }
}
