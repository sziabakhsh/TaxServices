using TaxServices.Application.DTOs.Cases;
using TaxServices.Application.DTOs.DocumentRequests;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Documents;

namespace TaxServices.Api.Tests.Workflow;

[Trait("Category", "Unit")]
public class DocumentRequestWorkflowTests
{
    [Fact]
    public async Task The_whole_checklist_round_trip_moves_the_case()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2025);

        // Staff asks for a T4: the case waits for the client.
        var t4 = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T4 from your employer",
            Category = DocumentCategory.IncomeSlip
        }, "staff-user");

        Assert.Equal(DocumentRequestStatus.Open, t4.Status);
        Assert.Equal(CaseStatus.WaitingForClient, await t.CaseStatusAsync(taxCase.Id));

        // The client answers the line: the file lands in the case and the year,
        // with the category of the line, and the case is back in progress.
        var upload = WorkflowTestContext.Pdf(client.Id, documentRequestId: t4.Id, category: DocumentCategory.Other);
        var file = await t.Documents.UploadAsync(upload);

        Assert.Equal(taxCase.Id, file.TaxCaseId);
        Assert.Equal(2025, file.TaxYear);
        Assert.Equal(DocumentCategory.IncomeSlip, file.Category);
        Assert.Equal("T4 from your employer", file.DocumentRequestTitle);
        Assert.Equal(CaseStatus.InProgress, await t.CaseStatusAsync(taxCase.Id));

        var lines = (await t.Requests.GetByTaxCaseAsync(taxCase.Id)).ToList();
        Assert.Equal(DocumentRequestStatus.Submitted, lines.Single().Status);

        // Staff rejects it: the line is open again and the case waits again.
        await t.Documents.ReviewAsync(file.Id, new ReviewDocumentRequest
        {
            Accepted = false,
            Note = "The scan is unreadable."
        });

        lines = (await t.Requests.GetByTaxCaseAsync(taxCase.Id)).ToList();
        Assert.Equal(DocumentRequestStatus.Open, lines.Single().Status);
        Assert.Equal("The scan is unreadable.", lines.Single().Documents.Single().ReviewNote);
        Assert.Equal(CaseStatus.WaitingForClient, await t.CaseStatusAsync(taxCase.Id));

        // A better file, accepted: the line is fulfilled.
        var second = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, documentRequestId: t4.Id));
        await t.Documents.ReviewAsync(second.Id, new ReviewDocumentRequest { Accepted = true });

        lines = (await t.Requests.GetByTaxCaseAsync(taxCase.Id)).ToList();
        Assert.Equal(DocumentRequestStatus.Fulfilled, lines.Single().Status);
        Assert.NotNull(lines.Single().FulfilledAt);
        Assert.Equal(CaseStatus.InProgress, await t.CaseStatusAsync(taxCase.Id));

        // A fulfilled line takes no more files.
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, documentRequestId: t4.Id)));
    }

    [Fact]
    public async Task Rejecting_without_a_reason_is_refused()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var document = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            t.Documents.ReviewAsync(document.Id, new ReviewDocumentRequest { Accepted = false }));
    }

    [Fact]
    public async Task Cancelling_the_last_open_line_puts_the_case_back_in_progress()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress);

        var line = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "RRSP receipts"
        }, null);

        Assert.Equal(CaseStatus.WaitingForClient, await t.CaseStatusAsync(taxCase.Id));

        await t.Requests.CancelAsync(line.Id);

        Assert.Equal(CaseStatus.InProgress, await t.CaseStatusAsync(taxCase.Id));
        Assert.Empty(await t.Requests.GetMineByTaxCaseAsync(client.UserId!, taxCase.Id));
    }

    [Fact]
    public async Task A_draft_case_collects_its_checklist_without_waiting_for_the_client()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Draft);

        await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "Notice of assessment 2024"
        }, null);

        Assert.Equal(CaseStatus.Draft, await t.CaseStatusAsync(taxCase.Id));
        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            t.Requests.GetMineByTaxCaseAsync(client.UserId!, taxCase.Id));
    }

    [Fact]
    public async Task A_case_cannot_be_completed_while_documents_are_outstanding()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress);

        var line = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T5"
        }, null);
        await t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, documentRequestId: line.Id));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Cases.UpdateAsync(taxCase.Id, new UpdateTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = taxCase.TaxYear,
                Status = CaseStatus.Completed,
                Description = "Done"
            }));
    }

    [Fact]
    public async Task A_line_of_another_client_cannot_be_answered()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var other = await t.AddClientAsync("other@example.com");
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open);

        var line = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T4"
        }, null);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            t.Documents.UploadAsync(WorkflowTestContext.Pdf(other.Id, documentRequestId: line.Id)));
    }
}
