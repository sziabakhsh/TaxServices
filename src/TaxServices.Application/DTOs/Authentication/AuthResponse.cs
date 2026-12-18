namespace TaxServices.Application.DTOs.Authentication
{
    public class AuthResponse
    {
        public string? AccessToken { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public bool RequiresTwoFactor { get; set; }

        // True after a client registers: no token is issued until the
        // email address is confirmed from the link we send.
        public bool RequiresEmailConfirmation { get; set; }
    }
}