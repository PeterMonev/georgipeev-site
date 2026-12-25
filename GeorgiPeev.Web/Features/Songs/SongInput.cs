using System.ComponentModel.DataAnnotations;
using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.Songs;

/// <summary>What the admin form sends, for both create and update.</summary>
public sealed record SongInput(
    [property: LocalizedText(200, RequireBg = true)] Localized Title,

    /// <summary>A YouTube address or a bare id; only the id is kept.</summary>
    [property: Required(ErrorMessage = "Required")]
    [property: YouTubeVideo]
    string YouTube,

    [property: OptionalUrl]
    [property: MaxLength(400, ErrorMessage = "TooLong")]
    string? SpotifyUrl,

    // Recorded music, not history: anything outside this is a typo.
    [property: RangeAttribute(1950, 2100, ErrorMessage = "OutOfRange")]
    int? Year,

    bool IsPublished,
    uint Version);
