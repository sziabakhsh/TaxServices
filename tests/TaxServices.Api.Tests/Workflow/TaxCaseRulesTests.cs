using Microsoft.EntityFrameworkCore;
using TaxServices.Application.DTOs.Cases;
using TaxServices.Domain.Cases;

namespace TaxServices.Api.Tests.Workflow;

[Trait("Category", "Unit")]
public class TaxCaseRulesTests
{
    [Theory]
    [InlineData(CaseStatus.Draft, CaseStatus.Open, true)]
    [InlineData(CaseStatus.Draft, CaseStatus.Completed, false)]
    [InlineData(CaseStatus.Open, CaseStatus.WaitingForClient, true)]
    [InlineData(CaseStatus.WaitingForClient, CaseStatus.Completed, false)]
    [InlineData(CaseStatus.InProgress, CaseStatus.Completed, true)]
    [InlineData(CaseStatus.Completed, CaseStatus.Draft, false)]
    [InlineData(CaseStatus.Completed, CaseStatus.InProgress, true)]
    [InlineData(CaseStatus.Cancelled, CaseStatus.Open, true)]
    [InlineData(CaseStatus.InProgress, CaseStatus.InProgress, true)]
    public void Status_moves_follow_the_workflow(CaseStatus from, CaseStatus to, bool allowed)
    {
        Assert.Equal(allowed, TaxCaseRules.CanMove(from, to));
    }

    [Fact]
    public async Task Update_rejects_a_move_the_workflow_does_not_allow()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Completed);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Cases.UpdateAsync(taxCase.Id, new UpdateTaxCaseRequest
            {
                ServiceId = service.Id,
                TaxYear = taxCase.TaxYear,
                Status = CaseStatus.Draft,
                Description = "x"
            }));
    }

    [Fact]
    public async Task Second_live_case_for_the_same_service_and_year_is_refused()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2025);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            t.Cases.CreateAsync(new CreateTaxCaseRequest
            {
                ClientId = client.Id,
                ServiceId = service.Id,
                TaxYear = 2025,
                Description = "Duplicate"
            }));

        // Another year is fine.
        var next = await t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = client.Id,
            ServiceId = service.Id,
            TaxYear = 2026,
            Description = "Next year"
        });

        Assert.Equal(CaseStatus.Draft, next.Status);
    }

    [Fact]
    public async Task A_cancelled_case_does_not_block_a_new_one()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        await t.AddCaseAsync(client, service, CaseStatus.Cancelled, taxYear: 2025);

        var created = await t.Cases.CreateAsync(new CreateTaxCaseRequest
        {
            ClientId = client.Id,
            ServiceId = service.Id,
            TaxYear = 2025,
            Description = "Again"
        });

        Assert.NotEqual(Guid.Empty, created.Id);
    }

    [Fact]
    public async Task Client_does_not_see_draft_cases()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var draft = await t.AddCaseAsync(client, service, CaseStatus.Draft, taxYear: 2024);
        var open = await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2025);

        var mine = (await t.Cases.GetMineAsync(client.UserId!)).ToList();

        Assert.Single(mine);
        Assert.Equal(open.Id, mine[0].Id);
        Assert.Null(await t.Cases.GetMineByIdAsync(client.UserId!, draft.Id));
    }

    [Fact]
    public async Task Changing_the_year_of_a_case_moves_its_documents_to_that_year()
    {
        using var t = new WorkflowTestContext();
        var client = await t.AddClientAsync();
        var service = await t.AddServiceAsync();
        var taxCase = await t.AddCaseAsync(client, service, CaseStatus.Open, taxYear: 2024);
        var document = await t.Documents.UploadAsync(WorkflowTestContext.Pdf(client.Id, taxCase.Id));

        await t.Cases.UpdateAsync(taxCase.Id, new UpdateTaxCaseRequest
        {
            ServiceId = service.Id,
            TaxYear = 2025,
            Status = CaseStatus.Open,
            Description = "Corrected year"
        });

        var stored = await t.Db.Documents.AsNoTracking().SingleAsync(d => d.Id == document.Id);
        Assert.Equal(2025, stored.TaxYear);
    }
}
