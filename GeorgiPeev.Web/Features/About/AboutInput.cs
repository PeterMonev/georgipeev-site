using System.ComponentModel.DataAnnotations;
using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.About;

/// <summary>
/// What the admin form sends. There is only ever one profile, so there is no
/// create and no delete — only a save.
/// </summary>
public sealed record AboutInput(
    [property: LocalizedText(6000, RequireBg = true)] Localized Bio,
    [property: Url(ErrorMessage = "InvalidUrl")]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? SpotifyUrl,
    [property: Url(ErrorMessage = "InvalidUrl")]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? AppleMusicUrl,
    [property: Url(ErrorMessage = "InvalidUrl")]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? YouTubeUrl,
    [property: Url(ErrorMessage = "InvalidUrl")]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? InstagramUrl,
    [property: Url(ErrorMessage = "InvalidUrl")]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? FacebookUrl,
    uint Version);
