using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace GeorgiPeev.Web.Features.Songs;

/// <summary>
/// Turns whatever was copied out of a browser into a YouTube video id.
///
/// Georgi will paste an address, not an id, and the address he has will be
/// whichever one YouTube gave him: a watch link with a playlist and a start
/// time hanging off it, a youtu.be link from the share button, or a /shorts/
/// one. All of them carry the same eleven characters, and those are what the
/// site stores — so a song does not quietly come with somebody else's
/// playlist attached.
/// </summary>
internal static partial class YouTubeRef
{
    /// <summary>The id itself: eleven characters, letters, digits, dash, underscore.</summary>
    [GeneratedRegex("^[A-Za-z0-9_-]{11}$")]
    private static partial Regex BareId { get; }

    /// <summary>youtu.be/ID, /shorts/ID, /embed/ID, /live/ID — the id is in the path.</summary>
    [GeneratedRegex(@"(?:youtu\.be/|/shorts/|/embed/|/live/|/v/)([A-Za-z0-9_-]{11})")]
    private static partial Regex InPath { get; }

    /// <summary>watch?v=ID — the id is a query parameter.</summary>
    [GeneratedRegex(@"[?&]v=([A-Za-z0-9_-]{11})")]
    private static partial Regex InQuery { get; }

    public static bool TryParse(string? text, out string id)
    {
        id = "";
        if (string.IsNullOrWhiteSpace(text))
        {
            return false;
        }

        var trimmed = text.Trim();

        if (BareId.IsMatch(trimmed))
        {
            id = trimmed;
            return true;
        }

        foreach (var pattern in new[] { InQuery, InPath })
        {
            var match = pattern.Match(trimmed);
            if (match.Success)
            {
                id = match.Groups[1].Value;
                return true;
            }
        }

        return false;
    }
}

/// <summary>
/// Accepts anything <see cref="YouTubeRef"/> can read an id out of, so the
/// form can be filled in by pasting and the error, when there is one, says
/// the real thing: this is not a YouTube video.
/// </summary>
[AttributeUsage(
    AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter,
    AllowMultiple = false)]
public sealed class YouTubeVideoAttribute() : ValidationAttribute("InvalidYouTube")
{
    public override bool IsValid(object? value) =>
        value is string text && YouTubeRef.TryParse(text, out _);
}
