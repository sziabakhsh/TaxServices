using TaxServices.Application.DTOs.Businesses;
using TaxServices.Application.DTOs.Cases;
using TaxServices.Application.DTOs.Invoices;
using TaxServices.Application.Services;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Clients;

namespace TaxServices.Api.Tests.Workflow;

[Trait("Category", "Unit")]
public class BusinessAndInvoiceTests
{
    [Theory]
    [InlineData("123 456 789", "123456789")]
    [InlineData("123456789rc0001", "123456789RC0001")]
    public void Business_number_is_normalized(string input, string expected)
    {
        Assert.Equal(expected, BusinessService.NormalizeBusinessNumber(input));
    }

    [Theory]
    [InlineData("12345")]
    [InlineData("123456789RC01")]
    public void Wrong_business_number_is_refused(string input)
    {
        Assert.Throws<ArgumentException>(() => BusinessService.NormalizeBusinessNumber(input));
    }

    [Fact]
    public async Task A_corporate_case_is_for_a_business_of_the_client_and_does_not_clash_with_the_personal_one()
    {
        using var t = new WorkflowTestContext();
        var businesses = new BusinessService(t.Db, t.Tenant);
        var client = await t.AddClientAsync();
        var partner = await t.AddClientAsync("partner@example.com");
        var service = await t.AddServiceAsync("Tax return");

        var company = await businesses.AddToClientAsync(client.Id, new AddClientBusinessRequest
        {
            LegalName = "Doe Consulting Inc.",
            BusinessNumber = "123456789",
            RelationshipType = RelationshipType.Owner
        });

        // The same business added to a partner is kept once.
        var shared = await businesses.AddToClientAsync(partner.Id, new AddClientBusinessRequest
        {
            LegalName = "Doe Consulting Inc.",
            BusinessNumber = "123 456 789",
            RelationshipType = RelationshipType.Partner
        });
        Assert.Equal(company.BusinessId, shared.BusinessId);

        var personal = await t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = client.Id,
            ServiceId = service.Id,
            TaxYear = 2025,
            Description = "T1"
        });

        var corporate = await t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = client.Id,
            ServiceId = service.Id,
            BusinessId = company.BusinessId,
            TaxYear = 2025,
            Description = "T2"
        });

        Assert.Null(personal.BusinessId);
        Assert.Equal("Doe Consulting Inc.", corporate.BusinessName);

        // A business the client is not linked to is refused.
        var stranger = await t.AddClientAsync("stranger@example.com");
        await Assert.ThrowsAsync<ArgumentException>(() => t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = stranger.Id,
            ServiceId = service.Id,
            BusinessId = company.BusinessId,
            TaxYear = 2025,
            Description = "Not theirs"
        }));

        // Once the link ends, no new case for that business.
        await businesses.EndRelationshipAsync(client.Id, company.BusinessId);
        await Assert.ThrowsAsync<ArgumentException>(() => t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = client.Id,
            ServiceId = service.Id,
            BusinessId = company.BusinessId,
            TaxYear = 2026,
            Description = "After the link ended"
        }));
    }

    [Fact]
    public async Task An_invoice_bills_a_case_of_its_own_client()
    {
        using var t = new WorkflowTestContext();
        var invoices = new InvoiceService(t.Db, t.Tenant, t.Notifications);
        var client = await t.AddClientAsync();
        var other = await t.AddClientAsync("other@example.com");
        var service = await t.AddServiceAsync("Personal tax return");
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.InProgress, taxYear: 2025);
        var otherCase = await t.AddCaseAsync(other, service, CaseStatus.InProgress, taxYear: 2025);

        CreateInvoiceRequest Request(Guid clientId, Guid caseId) => new()
        {
            ClientId = clientId,
            TaxCaseId = caseId,
            IssueDate = DateTime.UtcNow.Date,
            DueDate = DateTime.UtcNow.Date.AddDays(30),
            TaxRate = 5,
            Items =
            [
                new InvoiceItemRequest
                {
                    ServiceId = service.Id,
                    Description = "T1 preparation",
                    Quantity = 1,
                    UnitPrice = 100
                }
            ]
        };

        var invoice = await invoices.CreateAsync(Request(client.Id, taxCase.Id));

        Assert.Equal(taxCase.Id, invoice.TaxCaseId);
        Assert.Equal("Personal tax return 2025", invoice.TaxCaseLabel);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            invoices.CreateAsync(Request(client.Id, otherCase.Id)));
    }
}
