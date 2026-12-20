using TaxServices.Application.DTOs.Invoices;
using TaxServices.Application.Services;
using TaxServices.Domain.Cases;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// A second invoice for a tax case is usually a mistake, so it needs a confirmation.
/// </summary>
[Trait("Category", "Unit")]
public class InvoicePerCaseTests
{
    private static CreateInvoiceRequest Request(Guid clientId, Guid serviceId, Guid caseId, bool allowAnother = false) => new()
    {
        ClientId = clientId,
        TaxCaseId = caseId,
        IssueDate = DateTime.UtcNow.Date,
        DueDate = DateTime.UtcNow.Date.AddDays(14),
        TaxRate = 5,
        AllowAnotherInvoiceForCase = allowAnother,
        Items =
        [
            new InvoiceItemRequest
            {
                ServiceId = serviceId,
                Description = "Personal tax return",
                Quantity = 1,
                UnitPrice = 250,
                DiscountAmount = 0
            }
        ]
    };

    [Fact]
    public async Task A_second_invoice_for_a_case_needs_a_confirmation()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2025);
        var invoices = new InvoiceService(t.Db, t.Tenant, t.Notifications);

        var first = await invoices.CreateAsync(Request(client.Id, service.Id, taxCase.Id));

        var error = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            invoices.CreateAsync(Request(client.Id, service.Id, taxCase.Id)));
        Assert.Contains(first.InvoiceNumber, error.Message);

        var second = await invoices.CreateAsync(Request(client.Id, service.Id, taxCase.Id, allowAnother: true));
        Assert.NotEqual(first.Id, second.Id);
    }

    [Fact]
    public async Task A_cancelled_invoice_does_not_block_a_new_one()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2025);
        var invoices = new InvoiceService(t.Db, t.Tenant, t.Notifications);

        var first = await invoices.CreateAsync(Request(client.Id, service.Id, taxCase.Id));
        await invoices.CancelAsync(first.Id);

        var next = await invoices.CreateAsync(Request(client.Id, service.Id, taxCase.Id));
        Assert.NotEqual(first.Id, next.Id);
    }
}
