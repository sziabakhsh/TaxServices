using Microsoft.EntityFrameworkCore;
using TaxServices.Application.DTOs.Cases;
using TaxServices.Application.DTOs.DocumentRequests;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Domain.Cases;

namespace TaxServices.Api.Tests.Workflow;

[Trait("Category", "Unit")]
public class CaseNotificationTests
{
    [Fact]
    public async Task Client_is_told_when_documents_are_needed_and_when_a_file_is_rejected()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync("jane@example.com");
        var employee = await t.AddEmployeeAsync("accountant@example.com");
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open, employee: employee);

        var line = await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T4"
        }, null);

        // A second line while already waiting sends no second email.
        await t.Requests.CreateAsync(new CreateDocumentRequestRequest
        {
            TaxCaseId = taxCase.Id,
            Title = "T5"
        }, null);

        var file = await t.Documents.UploadAsync(
            WorkflowTestContext.Pdf(client.Id, documentRequestId: line.Id));

        await t.Documents.ReviewAsync(file.Id, new ReviewDocumentRequest
        {
            Accepted = false,
            Note = "Page 2 is missing <b>"
        });

        var mails = await t.Db.Notifications.AsNoTracking().OrderBy(n => n.CreatedAt).ToListAsync();

        Assert.Single(mails, m => m.Type == "TaxCaseStatusChanged" && m.RecipientEmail == "jane@example.com");
        Assert.Single(mails, m => m.Type == "ClientDocumentUploaded" && m.RecipientEmail == "accountant@example.com");

        var rejected = Assert.Single(mails, m => m.Type == "DocumentRejected");
        Assert.Equal("jane@example.com", rejected.RecipientEmail);
        Assert.Contains("Page 2 is missing &lt;b&gt;", rejected.HtmlBody);
    }

    [Fact]
    public async Task Client_is_told_when_the_case_is_completed_but_not_about_internal_moves()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open);

        async Task Move(CaseStatus status) =>
            await t.Cases.UpdateAsync(taxCase.Id, new UpdateTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = taxCase.TaxYear,
                Status = status,
                Description = "x"
            });

        await Move(CaseStatus.InProgress);
        Assert.Equal(0, await t.Db.Notifications.CountAsync());

        await Move(CaseStatus.Completed);
        var mail = await t.Db.Notifications.AsNoTracking().SingleAsync();
        Assert.StartsWith("Your tax file is complete", mail.Subject);
    }
}
