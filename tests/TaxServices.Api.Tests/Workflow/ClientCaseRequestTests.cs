using TaxServices.Application.DTOs.Businesses;
using TaxServices.Application.DTOs.Cases;
using TaxServices.Application.Services;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Clients;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// A client asks for a service from the portal.
/// </summary>
[Trait("Category", "Unit")]
public class ClientCaseRequestTests
{
    [Fact]
    public async Task The_request_is_an_open_unassigned_case_the_client_sees()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();

        var created = await t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
        {
            ServiceId = service.Id,
            TaxYear = 2025,
            Description = "  My T1 for 2025  "
        });

        Assert.Equal(CaseStatus.Open, created.Status);
        Assert.Null(created.EmployeeId);
        Assert.Equal(client.Id, created.ClientId);
        Assert.Equal("My T1 for 2025", created.Description);

        var mine = await t.Cases.GetMineAsync(client.UserId!);
        Assert.Contains(mine, x => x.Id == created.Id);
    }

    [Fact]
    public async Task An_empty_description_gets_a_default_text()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();

        var created = await t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
        {
            ServiceId = service.Id,
            TaxYear = 2025
        });

        Assert.False(string.IsNullOrWhiteSpace(created.Description));
    }

    [Fact]
    public async Task The_same_service_and_year_is_not_requested_twice()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var request = new CreateMyTaxCaseRequest { ServiceId = service.Id, TaxYear = 2025 };

        await t.Cases.CreateMineAsync(client.UserId!, request);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Cases.CreateMineAsync(client.UserId!, request));
    }

    [Fact]
    public async Task A_future_year_or_an_inactive_service_is_refused()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();

        await Assert.ThrowsAsync<ArgumentException>(() =>
            t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = DateTime.UtcNow.Year + 1
            }));

        service.IsActive = false;
        await t.Db.SaveChangesAsync();

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = 2025
            }));
    }

    [Fact]
    public async Task Corporate_work_is_only_for_the_clients_own_business()
    {
        using var t = new WorkflowTestContext();
        var businesses = new BusinessService(t.Db, t.Tenant);
        var client = await t.AddClientAsync();
        var other = await t.AddClientAsync("other@example.com");
        var service = await t.AddServiceAsync("Corporate tax return (T2)");

        var company = await businesses.AddToClientAsync(client.Id, new AddClientBusinessRequest
        {
            LegalName = "Doe Consulting Inc.",
            BusinessNumber = "123456789",
            RelationshipType = RelationshipType.Owner
        });

        var corporate = await t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
        {
            ServiceId = service.Id,
            BusinessId = company.BusinessId,
            TaxYear = 2025
        });

        Assert.Equal("Doe Consulting Inc.", corporate.BusinessName);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            t.Cases.CreateMineAsync(other.UserId!, new CreateMyTaxCaseRequest
            {
                ServiceId = service.Id,
                BusinessId = company.BusinessId,
                TaxYear = 2025
            }));
    }

    [Fact]
    public async Task An_inactive_client_cannot_request()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();

        client.IsActive = false;
        await t.Db.SaveChangesAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Cases.CreateMineAsync(client.UserId!, new CreateMyTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = 2025
            }));
    }
}
