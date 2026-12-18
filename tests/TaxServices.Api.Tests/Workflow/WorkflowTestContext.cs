using System.Text;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using TaxServices.Application.Configuration;
using TaxServices.Application.DTOs.Documents;
using TaxServices.Application.Interfaces;
using TaxServices.Application.Services;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Clients;
using TaxServices.Domain.Documents;
using TaxServices.Domain.Employees;
using TaxServices.Domain.Services;
using TaxServices.Infrastructure;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// A real TaxServicesDbContext on in-memory SQLite, with the services of the
/// case and document workflow built on it, for one test.
/// </summary>
public sealed class WorkflowTestContext : IDisposable
{
    private readonly SqliteConnection _connection;

    public WorkflowTestContext()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<TaxServicesDbContext>()
            .UseSqlite(_connection)
            .Options;

        Db = new TaxServicesDbContext(options);
        Db.Database.EnsureCreated();

        Tenant = new FixedTenantContext(TenantId);
        Notifications = new NotificationService(Db);
        Notifier = new CaseNotifier(Db, Notifications);

        Documents = new DocumentService(
            Db,
            new InMemoryFileStorage(),
            Tenant,
            new PassThroughEncryption(),
            new FileUploadValidator(Options.Create(new FileUploadOptions
            {
                MaxFileSizeBytes = 10 * 1024 * 1024,
                AllowedExtensions = [".pdf"],
                AllowedContentTypes = ["application/pdf"]
            })),
            Notifier);

        Cases = new TaxCaseService(Db, Tenant, Notifier);
        Requests = new DocumentRequestService(Db, Tenant, Notifier);
    }

    public Guid TenantId { get; } = Guid.NewGuid();

    public TaxServicesDbContext Db { get; }

    public ITenantContext Tenant { get; }

    public NotificationService Notifications { get; }

    public CaseNotifier Notifier { get; }

    public DocumentService Documents { get; }

    public TaxCaseService Cases { get; }

    public DocumentRequestService Requests { get; }

    public async Task<CaseStatus> CaseStatusAsync(Guid taxCaseId)
    {
        Db.ChangeTracker.Clear();
        return (await Db.TaxCases.AsNoTracking().SingleAsync(x => x.Id == taxCaseId)).Status;
    }

    public async Task<Client> AddClientAsync(string email = "client@example.com")
    {
        var client = new Client
        {
            Id = Guid.NewGuid(),
            TenantId = TenantId,
            FirstName = "Jane",
            LastName = "Doe",
            Email = email,
            IsActive = true,
            UserId = "client-user-" + Guid.NewGuid()
        };

        Db.Clients.Add(client);
        await Db.SaveChangesAsync();
        return client;
    }

    public async Task<Service> AddServiceAsync(string name = "Personal tax return")
    {
        var service = new Service
        {
            Id = Guid.NewGuid(),
            TenantId = TenantId,
            Name = name,
            IsActive = true
        };

        Db.Services.Add(service);
        await Db.SaveChangesAsync();
        return service;
    }

    public async Task<Employee> AddEmployeeAsync(string email = "staff@example.com")
    {
        var employee = new Employee
        {
            Id = Guid.NewGuid(),
            TenantId = TenantId,
            FirstName = "Sam",
            LastName = "Staff",
            Email = email,
            IsActive = true,
            UserId = "staff-user-" + Guid.NewGuid()
        };

        Db.Employees.Add(employee);
        await Db.SaveChangesAsync();
        return employee;
    }

    public async Task<TaxCase> AddCaseAsync(
        Client client,
        Service service,
        CaseStatus status,
        int taxYear = 2025,
        Employee? employee = null)
    {
        var taxCase = new TaxCase
        {
            Id = Guid.NewGuid(),
            TenantId = TenantId,
            ClientId = client.Id,
            ServiceId = service.Id,
            EmployeeId = employee?.Id,
            TaxYear = taxYear,
            Status = status,
            Description = "Test case",
            OpenedAt = DateTime.UtcNow
        };

        Db.TaxCases.Add(taxCase);
        await Db.SaveChangesAsync();
        Db.ChangeTracker.Clear();
        return taxCase;
    }

    public static UploadDocumentRequest Pdf(
        Guid clientId,
        Guid? taxCaseId = null,
        DocumentSource source = DocumentSource.Client,
        DocumentCategory category = DocumentCategory.IncomeSlip,
        int? taxYear = null,
        bool isVisibleToClient = true,
        Guid? documentRequestId = null)
    {
        var bytes = Encoding.UTF8.GetBytes("%PDF-1.4 test");

        return new UploadDocumentRequest
        {
            ClientId = clientId,
            TaxCaseId = taxCaseId,
            DocumentRequestId = documentRequestId,
            FileName = "t4.pdf",
            ContentType = "application/pdf",
            FileSize = bytes.Length,
            Content = new MemoryStream(bytes),
            Source = source,
            Category = category,
            TaxYear = taxYear,
            IsVisibleToClient = isVisibleToClient
        };
    }

    public void Dispose()
    {
        Db.Dispose();
        _connection.Dispose();
    }

    private sealed class FixedTenantContext(Guid tenantId) : ITenantContext
    {
        public Guid TenantId { get; } = tenantId;
    }

    private sealed class InMemoryFileStorage : IFileStorageService
    {
        private readonly Dictionary<string, byte[]> _files = new();

        public async Task UploadAsync(Stream stream, string path, string contentType, CancellationToken cancellationToken = default)
        {
            using var copy = new MemoryStream();
            await stream.CopyToAsync(copy, cancellationToken);
            _files[path] = copy.ToArray();
        }

        public Task<Stream> DownloadAsync(string path, CancellationToken cancellationToken = default) =>
            Task.FromResult<Stream>(new MemoryStream(_files[path]));

        public Task DeleteAsync(string path, CancellationToken cancellationToken = default)
        {
            _files.Remove(path);
            return Task.CompletedTask;
        }
    }

    private sealed class PassThroughEncryption : IFileEncryptionService
    {
        public async Task<Stream> EncryptAsync(Stream input, CancellationToken cancellationToken = default)
        {
            var copy = new MemoryStream();
            await input.CopyToAsync(copy, cancellationToken);
            copy.Position = 0;
            return copy;
        }

        public Task<Stream> DecryptAsync(Stream input, CancellationToken cancellationToken = default) =>
            EncryptAsync(input, cancellationToken);
    }
}
