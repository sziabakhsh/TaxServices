using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using TaxServices.Application.DTOs.Authentication;
using TaxServices.Application.Exceptions;
using TaxServices.Application.Interfaces;
using TaxServices.Infrastructure;
using TaxServices.Infrastructure.Configuration;
using TaxServices.Infrastructure.Identity;
using TaxServices.Infrastructure.Identity.Services;

namespace TaxServices.Api.Tests.Workflow;

/// <summary>
/// A client who registers signs in only after confirming the email address.
/// </summary>
public sealed class ClientEmailConfirmationTests : IDisposable
{
    private const string Password = "Secret#123";

    private readonly SqliteConnection _connection;
    private readonly ServiceProvider _provider;
    private readonly AsyncServiceScope _scope;
    private readonly CapturingAccountEmails _emails = new();
    private readonly AuthService _auth;
    private readonly UserManager<AppUser> _users;

    public ClientEmailConfirmationTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDataProtection();
        services.AddDbContext<TaxServicesDbContext>(options => options.UseSqlite(_connection));
        services
            .AddIdentityCore<AppUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<TaxServicesDbContext>()
            .AddDefaultTokenProviders();

        _provider = services.BuildServiceProvider();
        _scope = _provider.CreateAsyncScope();

        var db = _scope.ServiceProvider.GetRequiredService<TaxServicesDbContext>();
        db.Database.EnsureCreated();

        var roles = _scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        roles.CreateAsync(new IdentityRole("Client")).GetAwaiter().GetResult();

        _users = _scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        var tenantId = Guid.NewGuid();

        _auth = new AuthService(
            _users,
            new NoEmail(),
            new NotAnEmployee(),
            new FakeJwt(),
            Options.Create(new JwtOptions { ExpirationInMinutes = 60 }),
            db,
            new Tenant(tenantId),
            Options.Create(new PublicSiteOptions { TenantId = tenantId }),
            _emails,
            NullLogger<AuthService>.Instance);
    }

    [Fact]
    public async Task Register_Sends_Confirmation_And_Returns_No_Token()
    {
        var response = await RegisterAsync("new@client.test");

        Assert.True(response.RequiresEmailConfirmation);
        Assert.Null(response.AccessToken);
        Assert.Single(_emails.Confirmations);
        Assert.Equal("new@client.test", _emails.Confirmations[0].Email);
    }

    [Fact]
    public async Task Login_Is_Refused_Until_Email_Is_Confirmed()
    {
        await RegisterAsync("wait@client.test");

        await Assert.ThrowsAsync<EmailNotConfirmedException>(() =>
            _auth.LoginAsync(new LoginRequest { Email = "wait@client.test", Password = Password }));
    }

    [Fact]
    public async Task Wrong_Password_Still_Says_Invalid_Credentials()
    {
        await RegisterAsync("wrong@client.test");

        await Assert.ThrowsAsync<InvalidCredentialsException>(() =>
            _auth.LoginAsync(new LoginRequest { Email = "wrong@client.test", Password = "Other#1234" }));
    }

    [Fact]
    public async Task Confirming_The_Link_Allows_Login()
    {
        await RegisterAsync("ok@client.test");

        await _auth.ConfirmEmailAsync(new ConfirmEmailRequest
        {
            Email = "ok@client.test",
            Token = Encode(_emails.Confirmations[0].Token)
        });

        var login = await _auth.LoginAsync(new LoginRequest { Email = "ok@client.test", Password = Password });

        Assert.Equal("token", login.AccessToken);
    }

    [Fact]
    public async Task A_Bad_Link_Is_Refused()
    {
        await RegisterAsync("bad@client.test");

        await Assert.ThrowsAsync<System.ComponentModel.DataAnnotations.ValidationException>(() =>
            _auth.ConfirmEmailAsync(new ConfirmEmailRequest
            {
                Email = "bad@client.test",
                Token = Encode("not-a-real-token")
            }));
    }

    [Fact]
    public async Task Resend_Sends_A_New_Link_Only_When_Waiting()
    {
        await RegisterAsync("again@client.test");

        await _auth.ResendEmailConfirmationAsync("again@client.test");
        await _auth.ResendEmailConfirmationAsync("nobody@client.test");

        Assert.Equal(2, _emails.Confirmations.Count);

        await _auth.ConfirmEmailAsync(new ConfirmEmailRequest
        {
            Email = "again@client.test",
            Token = Encode(_emails.Confirmations[1].Token)
        });

        await _auth.ResendEmailConfirmationAsync("again@client.test");

        Assert.Equal(2, _emails.Confirmations.Count);
    }

    [Fact]
    public async Task Setting_A_Password_From_An_Invitation_Confirms_The_Email()
    {
        var user = new AppUser
        {
            UserName = "staff-made@client.test",
            Email = "staff-made@client.test",
            FirstName = "Invited",
            LastName = "Client"
        };
        await _users.CreateAsync(user);

        var token = await _auth.GeneratePasswordSetupTokenAsync(user.Id);

        await _auth.SetPasswordAsync(new SetPasswordRequest
        {
            Email = "staff-made@client.test",
            Token = Encode(token),
            Password = Password,
            ConfirmPassword = Password
        });

        var login = await _auth.LoginAsync(new LoginRequest
        {
            Email = "staff-made@client.test",
            Password = Password
        });

        Assert.Equal("token", login.AccessToken);
    }

    private Task<AuthResponse> RegisterAsync(string email) =>
        _auth.RegisterAsync(new RegisterRequest
        {
            Email = email,
            Password = Password,
            FirstName = "Sara",
            LastName = "Client",
            PhoneNumber = ""
        });

    private static string Encode(string token) =>
        WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));

    public void Dispose()
    {
        _scope.DisposeAsync().AsTask().GetAwaiter().GetResult();
        _provider.Dispose();
        _connection.Dispose();
    }

    private sealed class CapturingAccountEmails : IAccountEmailService
    {
        public List<(string Email, string Token)> Confirmations { get; } = [];

        public Task SendInvitationAsync(string firstName, string email, string token, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public Task SendPasswordResetAsync(string email, string token, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public Task SendEmailConfirmationAsync(string firstName, string email, string token, CancellationToken cancellationToken = default)
        {
            Confirmations.Add((email, token));
            return Task.CompletedTask;
        }
    }

    private sealed class NoEmail : IEmailService
    {
        public Task SendAsync(string to, string subject, string htmlBody, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;
    }

    private sealed class NotAnEmployee : IEmployeeAccountStatusService
    {
        public Task<bool?> GetActiveStatusAsync(string userId, CancellationToken cancellationToken = default) =>
            Task.FromResult<bool?>(null);
    }

    private sealed class FakeJwt : IJwtTokenService
    {
        public Task<string> GenerateTokenAsync(string userId) => Task.FromResult("token");
    }

    private sealed class Tenant(Guid tenantId) : ITenantContext
    {
        public Guid TenantId { get; } = tenantId;
    }
}
