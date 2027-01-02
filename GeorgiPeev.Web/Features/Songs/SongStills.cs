using Microsoft.Extensions.Caching.Memory;

namespace GeorgiPeev.Web.Features.Songs;

/// <summary>
/// The picture from a song's video, fetched from YouTube once and handed out
/// from here.
///
/// The pages used to load it from YouTube themselves. Then a visitor whose
/// network does not know that address, or whose browser blocks it, saw a row of
/// broken covers, and everybody else was announced to Google for reading a
/// list of songs.
/// </summary>
internal sealed class SongStills(HttpClient youTube, IMemoryCache cache)
{
    public static readonly Uri Source = new("https://i.ytimg.com/");

    /// <summary>A still is about a hundred kilobytes. Anything like this is not one.</summary>
    public const long MaxBytes = 2 * 1024 * 1024;

    /// <summary>
    /// The largest, which only videos in high definition have, and the one that
    /// is always there.
    /// </summary>
    private static readonly string[] Sizes = ["maxresdefault", "hqdefault"];

    /// <summary>Long enough to ask rarely, short enough for a new picture to be noticed.</summary>
    private static readonly TimeSpan Kept = TimeSpan.FromDays(7);

    public bool TryGetKept(string youTubeId, out byte[]? picture) =>
        cache.TryGetValue(KeyFor(youTubeId), out picture);

    /// <summary>
    /// The picture, or null when YouTube could not be reached or has none. That
    /// answer is not kept: the next visitor may have better luck.
    /// </summary>
    public async Task<byte[]?> FetchAsync(string youTubeId, CancellationToken cancellationToken)
    {
        foreach (var size in Sizes)
        {
            try
            {
                using var response = await youTube.GetAsync(
                    $"vi/{Uri.EscapeDataString(youTubeId)}/{size}.jpg", cancellationToken);

                if (response.IsSuccessStatusCode && response.Content.Headers.ContentType?.MediaType == "image/jpeg")
                {
                    var picture = await response.Content.ReadAsByteArrayAsync(cancellationToken);
                    return cache.Set(KeyFor(youTubeId), picture, Kept);
                }
            }
            catch (HttpRequestException)
            {
                return null;
            }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                // It took too long, and the smaller one would as well.
                return null;
            }
        }

        return null;
    }

    private static string KeyFor(string youTubeId) => $"still:{youTubeId}";
}
