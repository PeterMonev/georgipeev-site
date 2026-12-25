using System.ComponentModel.DataAnnotations;

namespace GeorgiPeev.Web.Features.Enquiries;

/// <summary>What the form on the site sends.</summary>
public sealed record EnquiryInput(
    [property: Required(ErrorMessage = "Required")]
    [property: MaxLength(120, ErrorMessage = "TooLong")]
    string Name,

    [property: Required(ErrorMessage = "Required")]
    [property: EmailAddress(ErrorMessage = "InvalidEmail")]
    [property: MaxLength(200, ErrorMessage = "TooLong")]
    string Email,

    [property: MaxLength(40, ErrorMessage = "TooLong")]
    string? Phone,

    DateTimeOffset? EventDate,

    [property: Required(ErrorMessage = "Required")]
    [property: MinLength(20, ErrorMessage = "TooShort")]
    [property: MaxLength(2000, ErrorMessage = "TooLong")]
    string Message,

    /// <summary>
    /// The honeypot. It is in the markup, hidden from people and from screen
    /// readers, and a person therefore never fills it in. Most form spam is a
    /// script that fills every field it finds, which is exactly what this
    /// catches — without a puzzle for the person who is only trying to book a
    /// concert.
    /// </summary>
    string? Website);
