namespace TaxServices.Application.Exceptions;

public class EmailNotConfirmedException : Exception
{
    public EmailNotConfirmedException()
        : base("Please confirm your email address before signing in. Check your inbox for the confirmation link.")
    {
    }
}
