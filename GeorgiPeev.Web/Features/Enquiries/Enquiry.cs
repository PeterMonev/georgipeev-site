namespace GeorgiPeev.Web.Features.Enquiries;

/// <summary>
/// Someone asking Georgi to sing somewhere.
///
/// It is kept rather than emailed. An email needs an account with a sending
/// service, a domain that is allowed to send, and someone watching a mailbox;
/// a row needs none of that and cannot be lost in a spam folder. The admin is
/// where these are read, and the reply goes from Georgi's own mail program.
/// </summary>
public sealed class Enquiry
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Name { get; set; }

    /// <summary>Where the answer goes. The only field a reply cannot do without.</summary>
    public required string Email { get; set; }

    public string? Phone { get; set; }

    /// <summary>When the event is, as far as the sender knows. Often nothing yet.</summary>
    public DateTimeOffset? EventDate { get; set; }

    public required string Message { get; set; }

    public bool IsRead { get; set; }

    public DateTimeOffset CreatedUtc { get; set; }
}
