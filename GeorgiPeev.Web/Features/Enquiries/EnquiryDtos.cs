namespace GeorgiPeev.Web.Features.Enquiries;

/// <summary>One enquiry as the admin reads it. There is no public view of these at all.</summary>
public sealed record EnquiryItem(
    Guid Id,
    string Name,
    string Email,
    string? Phone,
    DateTimeOffset? EventDate,
    string Message,
    bool IsRead,
    DateTimeOffset CreatedUtc);

/// <summary>The list, with the count that belongs on a badge.</summary>
public sealed record EnquiryList(IReadOnlyList<EnquiryItem> Enquiries, int Unread);

/// <summary>Only the count, for the page that says there is something to read.</summary>
public sealed record UnreadEnquiries(int Unread);
