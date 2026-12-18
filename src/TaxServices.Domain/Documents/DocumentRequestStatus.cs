namespace TaxServices.Domain.Documents
{
    public enum DocumentRequestStatus
    {
        /// <summary>Waiting for the client to send a file.</summary>
        Open = 1,

        /// <summary>The client sent a file; staff has not reviewed it yet.</summary>
        Submitted = 2,

        /// <summary>Staff accepted a file for it.</summary>
        Fulfilled = 3,

        /// <summary>No longer needed.</summary>
        Cancelled = 4
    }
}
