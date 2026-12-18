using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TaxServices.Application.Interfaces;
using TaxServices.Domain.Admin;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Clients;
using TaxServices.Domain.Documents;
using TaxServices.Domain.Employees;
using TaxServices.Domain.Invoices;
using TaxServices.Domain.Notification;
using TaxServices.Domain.Payments;
using TaxServices.Domain.Services;
using TaxServices.Infrastructure.Identity;

namespace TaxServices.Infrastructure;

public class TaxServicesDbContext : IdentityDbContext<AppUser>, ITaxServicesDbContext
{

    public TaxServicesDbContext(
        DbContextOptions<TaxServicesDbContext> options)
        : base(options)
    {
    }

    public DbSet<Client> Clients => Set<Client>();
    public DbSet<IndividualProfile> IndividualProfiles => Set<IndividualProfile>();
    public DbSet<Business> Businesses => Set<Business>();
    public DbSet<ClientBusinessRelationship> ClientBusinessRelationships => Set<ClientBusinessRelationship>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<TaxCase> TaxCases => Set<TaxCase>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<DocumentRequest> DocumentRequests => Set<DocumentRequest>();
    public DbSet<DocumentSignature> DocumentSignatures => Set<DocumentSignature>();
    public DbSet<DocumentSignatureEvent> DocumentSignatureEvents => Set<DocumentSignatureEvent>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<ContactUs> ContactUs => Set<ContactUs>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(TaxServicesDbContext).Assembly);
    }

    public async Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        return await Database.BeginTransactionAsync(cancellationToken);
    }

    public async Task<Payment?> GetPaymentForUpdateAsync(
    Guid paymentId,
    Guid invoiceId,
    Guid tenantId,
    CancellationToken cancellationToken = default)
    {
        return await Payments
            .FromSqlInterpolated($@"
            SELECT *
            FROM dbo.Payments WITH (UPDLOCK, HOLDLOCK)
            WHERE Id = {paymentId}
              AND InvoiceId = {invoiceId}
              AND TenantId = {tenantId}
              AND Provider = {"Stripe"}")
            .SingleOrDefaultAsync(cancellationToken);
    }

}
