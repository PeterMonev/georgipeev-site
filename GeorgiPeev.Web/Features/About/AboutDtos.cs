using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.About;

/// <summary>
/// One place to listen or follow.
///
/// The server sends what it knows — which service, and the address — and not
/// how it should look. The name and the icon belong to the page, where they
/// can change without a deployment of the server.
/// </summary>
public sealed record ProfileLink(string Kind, string Url);

/// <summary>The public view: the biography in one language, and the links that are set.</summary>
public sealed record AboutView(string Bio, IReadOnlyList<ProfileLink> Links);

/// <summary>What the admin form reads: both languages, every link, and the row version.</summary>
public sealed record AboutAdminDetail(
    Localized Bio,
    string? SpotifyUrl,
    string? AppleMusicUrl,
    string? YouTubeUrl,
    string? InstagramUrl,
    string? FacebookUrl,
    uint Version);
