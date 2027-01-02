using System.Collections.Frozen;
using System.Text.Json;
using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.Site;

/// <summary>One text of the site as it was first written, and what may be done with it.</summary>
/// <param name="Optional">The page does without it: it may be left empty.</param>
/// <param name="Paragraphs">A text of several paragraphs and not a line.</param>
public sealed record FirstText(string Bg, string En, bool Optional = false, bool Paragraphs = false)
{
    public int MaxLength => Paragraphs ? SiteCatalog.LongestText : 600;
}

/// <summary>
/// Everything on the pages that is not a concert, a song, a story or a
/// photograph: every heading, button and sentence, and every spot that holds a
/// particular photograph.
///
/// The texts are client/src/site/words.json, the very file the pages are built
/// with, so a page and the server that describes it to Google cannot disagree.
/// </summary>
public static class SiteCatalog
{
    public const int LongestText = 12_000;

    public static readonly FrozenDictionary<string, FirstText> Words = Read();

    /// <summary>The spots. What stands there until one is chosen is decided in places.ts.</summary>
    public static readonly FrozenSet<string> Places = new[]
    {
        "home.wide", "home.tall",
        "home.1", "home.2", "home.3", "home.4", "home.5",
        "about.portrait", "contact.photo", "search.share",
    }.ToFrozenSet();

    private static FrozenDictionary<string, FirstText> Read()
    {
        using var stream = typeof(SiteCatalog).Assembly.GetManifestResourceStream("site/words.json")
            ?? throw new InvalidOperationException("words.json was not built into the server.");

        return JsonSerializer.Deserialize<Dictionary<string, FirstText>>(stream, JsonSerializerOptions.Web)!
            .ToFrozenDictionary();
    }

    /// <summary>What is wrong with a new text, in the codes the admin has sentences for, or null.</summary>
    public static string? Refuse(string key, Localized text)
    {
        if (!Words.TryGetValue(key, out var first))
        {
            return "Invalid";
        }

        return text switch
        {
            { Bg: "" } when !first.Optional => "BgRequired",
            _ when text.Bg.Length > first.MaxLength => "BgTooLong",
            _ when text.En.Length > first.MaxLength => "EnTooLong",
            _ => null,
        };
    }
}
