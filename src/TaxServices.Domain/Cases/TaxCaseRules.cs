namespace TaxServices.Domain.Cases
{
    /// <summary>
    /// The rules of the life of a tax case, in one place.
    /// </summary>
    public static class TaxCaseRules
    {
        /// <summary>
        /// A client sends documents only while the case is being worked on.
        /// </summary>
        public static bool AcceptsClientDocuments(CaseStatus status) =>
            status is CaseStatus.Open
                or CaseStatus.InProgress
                or CaseStatus.WaitingForClient;

        /// <summary>
        /// Staff may still add documents, such as the filed return, to a
        /// completed case, but not to a cancelled one.
        /// </summary>
        public static bool AcceptsStaffDocuments(CaseStatus status) =>
            status != CaseStatus.Cancelled;
    }
}
