using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.About;

/// <summary>
/// Who Georgi is, and where to listen to him. One row, forever.
///
/// A table with a single row is unusual enough to explain: the alternative is
/// a key-value settings table, where the biography and a Spotify address are
/// both "a string" and nothing stops a typo in a key from quietly losing
/// either. Here each field is itself, typed, length-limited and validated, and
/// the row either exists or is created the first time it is saved.
/// </summary>
public sealed class SiteProfile
{
    /// <summary>
    /// The row's identity, fixed at compile time. Nobody has to look it up,
    /// and a second row cannot be inserted by accident.
    /// </summary>
    public static readonly Guid SingletonId = new("0196d3f2-0000-7000-8000-000000000001");

    public Guid Id { get; init; } = SingletonId;

    /// <summary>The biography, as paragraphs separated by blank lines.</summary>
    public required Localized Bio { get; set; }

    public string? SpotifyUrl { get; set; }
    public string? AppleMusicUrl { get; set; }
    public string? YouTubeUrl { get; set; }
    public string? InstagramUrl { get; set; }
    public string? FacebookUrl { get; set; }

    public DateTimeOffset? UpdatedUtc { get; set; }
}
