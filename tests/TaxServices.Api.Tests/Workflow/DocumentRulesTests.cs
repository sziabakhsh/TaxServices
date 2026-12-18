using Microsoft.EntityFrameworkCore;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Api.Tests.Workflow;

[Trait("Category", "Unit")]
public class DocumentRulesTests
{
    [Fact]
    public async Task Document_in_a_case_takes_the_year_of_the_case()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2024);

        var document = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, taxCase.Id, taxYear: 2019));

        Assert.Equal(2024, document.TaxYear);
        Assert.Equal(DocumentCategory.IncomeSlip, document.Category);
        Assert.Equal(DocumentSource.Client, document.Source);
        Assert.Equal(DocumentReviewStatus.Pending, document.ReviewStatus);
    }

    [Fact]
    public async Task Document_outside_a_case_keeps_its_own_year()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();

        var document = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, taxYear: 2023));

        Assert.Null(document.TaxCaseId);
        Assert.Equal(2023, document.TaxYear);
    }

    [Theory]
    [InlineData(CaseStatus.Draft)]
    [InlineData(CaseStatus.Completed)]
    [InlineData(CaseStatus.Cancelled)]
    public async Task Client_cannot_upload_to_a_case_that_is_not_active(CaseStatus status)
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, status);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, taxCase.Id)));
    }

    [Fact]
    public async Task Staff_can_add_the_filed_return_to_a_completed_case_but_not_to_a_cancelled_one()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var completed = await t.AddCaseAsync(client, service, CaseStatus.Completed);
        var cancelled = await t.AddCaseAsync(client, service, CaseStatus.Cancelled, taxYear: 2023);

        var filed = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(
            client.Id, completed.Id, DocumentSource.Staff, DocumentCategory.TaxReturn));

        Assert.Equal(DocumentReviewStatus.Accepted, filed.ReviewStatus);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.UploadAsync(WorkflowTestContext.Pdf(
                client.Id, cancelled.Id, DocumentSource.Staff)));
    }

    [Fact]
    public async Task Internal_staff_files_are_hidden_from_the_client()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();

        var shared = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(
            client.Id, source: DocumentSource.Staff, category: DocumentCategory.TaxReturn));
        var internalFile = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(
            client.Id, source: DocumentSource.Staff, category: DocumentCategory.WorkingPaper,
            isVisibleToClient: false));

        var visible = (await t.Documents.GetVisibleToClientAsync(client.Id)).ToList();

        Assert.Contains(visible, d => d.Id == shared.Id);
        Assert.DoesNotContain(visible, d => d.Id == internalFile.Id);
        Assert.Null(await t.Documents.GetVisibleToClientByIdAsync(client.Id, internalFile.Id));
        Assert.Equal(2, (await t.Documents.GetByClientAsync(client.Id)).Count());
    }

    [Fact]
    public async Task Client_upload_cannot_be_hidden_or_uploaded_as_hidden()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();

        var document = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, isVisibleToClient: false));

        Assert.True(document.IsVisibleToClient);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.UpdateVisibilityAsync(document.Id, false));
    }

    [Fact]
    public async Task Moving_a_document_into_a_case_sets_the_year_of_the_case()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2022);

        var document = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, taxYear: 2025));

        await t.Documents.AssignToCaseAsync(document.Id, taxCase.Id);

        var stored = await t.Db.Documents.AsNoTracking().SingleAsync(d => d.Id == document.Id);
        Assert.Equal(taxCase.Id, stored.TaxCaseId);
        Assert.Equal(2022, stored.TaxYear);
    }
}
