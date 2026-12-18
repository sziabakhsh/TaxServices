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

        /// <summary>
        /// A draft is staff's own preparation; the client sees a case once it
        /// is opened.
        /// </summary>
        public static bool IsVisibleToClient(CaseStatus status) =>
            status != CaseStatus.Draft;

        public static bool IsClosed(CaseStatus status) =>
            status is CaseStatus.Completed or CaseStatus.Cancelled;

        private static readonly IReadOnlyDictionary<CaseStatus, CaseStatus[]> AllowedMoves =
            new Dictionary<CaseStatus, CaseStatus[]>
            {
                [CaseStatus.Draft] = [CaseStatus.Open, CaseStatus.Cancelled],
                [CaseStatus.Open] = [CaseStatus.InProgress, CaseStatus.WaitingForClient, CaseStatus.Cancelled],
                [CaseStatus.InProgress] = [CaseStatus.WaitingForClient, CaseStatus.Completed, CaseStatus.Cancelled],
                [CaseStatus.WaitingForClient] = [CaseStatus.InProgress, CaseStatus.Cancelled],
                // Reopening a closed case is allowed, back to work.
                [CaseStatus.Completed] = [CaseStatus.InProgress],
                [CaseStatus.Cancelled] = [CaseStatus.Open]
            };

        /// <summary>
        /// The statuses a case can move to from its current one, itself
        /// included.
        /// </summary>
        public static IReadOnlyList<CaseStatus> NextStatuses(CaseStatus current) =>
            AllowedMoves.TryGetValue(current, out var next)
                ? [current, .. next]
                : [current];

        public static bool CanMove(CaseStatus from, CaseStatus to) =>
            from == to || (AllowedMoves.TryGetValue(from, out var next) && next.Contains(to));
    }
}
