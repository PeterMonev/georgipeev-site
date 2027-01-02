using GeorgiPeev.Web.Features.Enquiries;

namespace GeorgiPeev.Web.Features.Overview;

/// <summary>
/// Everything the first page of the admin says: what comes next, what waits
/// for an answer, and what the site still lacks.
/// </summary>
public sealed record AdminOverview(
    NextConcert? NextConcert,
    int UpcomingConcerts,
    Tally Concerts,
    Tally News,
    Tally Songs,
    Tally Photos,
    int UnreadEnquiries,
    EnquiryItem? NewestEnquiry,
    ProfileProgress Profile);

/// <summary>The concert visitors see first. A draft is never next: nobody knows about it.</summary>
public sealed record NextConcert(
    Guid Id,
    string Slug,
    DateTimeOffset StartsAt,
    string Venue,
    string City,
    string? TicketUrl);

/// <summary>
/// One section in numbers. Unfinished counts only what visitors already see:
/// for a picture that is a missing description, for the rest a missing
/// English text.
/// </summary>
public sealed record Tally(int Published, int Drafts, int Unfinished);

/// <summary>How much of the biography page there is.</summary>
public sealed record ProfileProgress(bool HasBio, bool HasEnglishBio, int Links);
