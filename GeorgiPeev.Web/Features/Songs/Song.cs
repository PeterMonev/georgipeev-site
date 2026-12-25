using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.Songs;

/// <summary>
/// A song, as it is shown on the site: a title, a video to watch and a place
/// to hear it properly.
///
/// Neither the recording nor the video is hosted here. They live on YouTube
/// and Spotify, which is both the licence-safe answer and the one that costs
/// nothing to serve.
/// </summary>
public sealed class Song
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required Localized Title { get; set; }

    /// <summary>
    /// The eleven characters YouTube calls a video id, not the address it was
    /// pasted from. An address carries a playlist, a start time and whatever
    /// else was in the bar when it was copied; the id is the song.
    /// </summary>
    public required string YouTubeId { get; set; }

    /// <summary>Where to listen rather than watch. Not every song has one.</summary>
    public string? SpotifyUrl { get; set; }

    /// <summary>The year of the recording, when it is worth saying.</summary>
    public int? Year { get; set; }

    /// <summary>Georgi's own order. The newest song is not always the first one.</summary>
    public int SortOrder { get; set; }

    public bool IsPublished { get; set; }

    public DateTimeOffset CreatedUtc { get; set; }
    public DateTimeOffset? UpdatedUtc { get; set; }
}
