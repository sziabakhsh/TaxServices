using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// Files of a completed or cancelled case are the record of the work and stay put.
/// </summary>
[Trait("Category", "Unit")]
public class CompletedCaseFileTests
{
    [Theory]
    [InlineData(CaseStatus.Completed)]
    [InlineData(CaseStatus.Cancelled)]
    public async Task A_file_of_a_finished_case_cannot_be_deleted(CaseStatus status)
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2025);

        var file = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(
            client.Id, taxCaseId: taxCase.Id, source: DocumentSource.Staff));

        t.Db.TaxCases.Single(c => c.Id == taxCase.Id).Status = status;
        await t.Db.SaveChangesAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.DeleteAsync(file.Id));
        Assert.Single(t.Db.Documents.Where(d => d.Id == file.Id));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.AssignToCaseAsync(file.Id, null));
    }

    [Fact]
    public async Task A_file_of_an_open_case_can_still_be_deleted()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2025);

        var file = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(
            client.Id, taxCaseId: taxCase.Id, source: DocumentSource.Staff));

        await t.Documents.DeleteAsync(file.Id);

        Assert.Empty(t.Db.Documents.Where(d => d.Id == file.Id));
    }
}
