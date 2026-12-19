using TaxServices.Application.DTOs.DocumentRequests;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// A client takes back or corrects a file they sent, until staff review it.
/// </summary>
[Trait("Category", "Unit")]
public class ClientFileCorrectionTests
{
    [Fact]
    public async Task Deleting_a_file_waiting_for_review_reopens_its_checklist_line()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2025);

        var t4 = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T4",
            Category = DocumentCategory.IncomeSlip
        }, "staff-user");

        var file = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, documentRequestId: t4.Id));
        Assert.Equal(CaseStatus.InProgress, await t.CaseStatusAsync(taxCase.Id));

        await t.Documents.DeleteMineAsync(client.Id, file.Id);

        Assert.Empty(await t.Documents.GetVisibleToClientAsync(client.Id));
        var line = (await t.Requests.GetByTaxCaseAsync(taxCase.Id)).Single();
        Assert.Equal(DocumentRequestStatus.Open, line.Status);
        Assert.Equal(CaseStatus.WaitingForClient, await t.CaseStatusAsync(taxCase.Id));
    }

    [Fact]
    public async Task A_reviewed_file_cannot_be_deleted_or_changed()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();

        var file = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, taxYear: 2025));
        await t.Documents.ReviewAsync(file.Id, new ReviewDocumentRequest { Accepted = true });

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.DeleteMineAsync(client.Id, file.Id));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.UpdateMineDetailsAsync(client.Id, file.Id, new UpdateDocumentDetailsRequest
            {
                Category = DocumentCategory.Receipt,
                TaxYear = 2024
            }));
    }

    [Fact]
    public async Task Another_clients_file_or_a_staff_file_is_out_of_reach()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var other = await t.AddClientAsync("other@example.com");

        var theirs = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(other.Id, taxYear: 2025));
        var fromStaff = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, taxYear: 2025, source: DocumentSource.Staff));

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            t.Documents.DeleteMineAsync(client.Id, theirs.Id));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.DeleteMineAsync(client.Id, fromStaff.Id));
    }

    [Fact]
    public async Task The_category_and_year_of_a_loose_file_can_be_corrected()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();

        var file = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, taxYear: 2025));

        var changed = await t.Documents.UpdateMineDetailsAsync(client.Id, file.Id, new UpdateDocumentDetailsRequest
        {
            Category = DocumentCategory.Receipt,
            TaxYear = 2024
        });

        Assert.Equal(DocumentCategory.Receipt, changed.Category);
        Assert.Equal(2024, changed.TaxYear);
    }
}
