using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;

namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// Puts a page's meta tags into the built index.html. Pure text in, text
/// out — no HTTP, no database — so it can be tested with a string.
/// </summary>
internal static partial class SeoHtml
{
    public static string Render(string template, PageMeta meta, string pageUrl)
    {
        var tags = new List<string>
        {
            Meta("name", "description", meta.Description),
            // One address per page, so shares with ?utm=… and trailing slashes
            // all count towards the same result. Pages that must stay out of
            // search results say so instead.
            meta.Index
                ? $"<link rel=\"canonical\" href=\"{Encode(pageUrl)}\" />"
                : Meta("name", "robots", "noindex"),
            Meta("property", "og:title", meta.Title),
            Meta("property", "og:description", meta.Description),
            Meta("property", "og:type", meta.Type),
            Meta("property", "og:url", pageUrl),
            Meta("property", "og:site_name", "Георги Пеев"),
            Meta("property", "og:locale", "bg_BG"),
        };

        if (meta.Image is { } image)
        {
            tags.Add(Meta("property", "og:image", image.Url));
            tags.Add(Meta("property", "og:image:width", image.Width.ToString(CultureInfo.InvariantCulture)));
            tags.Add(Meta("property", "og:image:height", image.Height.ToString(CultureInfo.InvariantCulture)));
            tags.Add(Meta("name", "twitter:card", "summary_large_image"));
        }

        foreach (var picture in meta.Pictures ?? [])
        {
            tags.Add($"<link rel=\"preload\" as=\"image\" fetchpriority=\"high\" href=\"{Encode(picture.Url)}\" media=\"{Encode(picture.Media)}\" />");
        }

        if (meta.Facts is not null)
        {
            // Not HTML-encoded: inside a script element nothing is decoded. The
            // serializer writes < and > as \u003C and \u003E by itself, which
            // is what keeps a venue named "</script>" from ending this one.
            tags.Add($"<script type=\"application/ld+json\">{meta.Facts.ToJsonString()}</script>");
        }

        var block = string.Concat(tags.Select(tag => "    " + tag + "\n"));

        return TitleTag()
            // Through a function: in a plain replacement a "$" in the title would
            // be read as an instruction.
            .Replace(template, _ => $"<title>{Encode(meta.Title)}</title>", 1)
            .Replace("</head>", block + "  </head>", StringComparison.Ordinal);
    }

    private static string Meta(string kind, string key, string value) =>
        $"<meta {kind}=\"{key}\" content=\"{Encode(value)}\" />";

    /// <summary>
    /// Every value came from the database or the URL. Encoding is what stops
    /// a venue named "&lt;script&gt;" from becoming a script.
    /// </summary>
    private static string Encode(string value) => WebUtility.HtmlEncode(value);

    [GeneratedRegex("<title>.*?</title>", RegexOptions.Singleline)]
    private static partial Regex TitleTag();
}
