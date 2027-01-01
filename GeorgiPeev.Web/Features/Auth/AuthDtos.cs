using System.ComponentModel.DataAnnotations;

namespace GeorgiPeev.Web.Features.Auth;

/// <summary>
/// The limits are far above any real password. They are there because the server
/// has to grind through whatever it is sent, and anybody may send.
/// </summary>
public sealed record LoginRequest(
    [property: MaxLength(256, ErrorMessage = "TooLong")]
    string Email,

    [property: MaxLength(256, ErrorMessage = "TooLong")]
    string Password);

/// <summary>What the browser learns about who is signed in. Nothing sensitive.</summary>
public sealed record CurrentUser(string Email);

public sealed record ChangePasswordRequest(
    [property: MaxLength(256, ErrorMessage = "TooLong")]
    string CurrentPassword,

    [property: MaxLength(256, ErrorMessage = "TooLong")]
    string NewPassword);
