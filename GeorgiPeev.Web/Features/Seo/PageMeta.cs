using System.Text.Json.Nodes;

namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// What a crawler learns about a page before any JavaScript runs: the
/// title in the tab and in search results, the description under it, the
/// picture Facebook and Viber show next to a shared link.
/// </summary>
public sealed record PageMeta(
    string Title,
    string Description,
    /// <summary>The picture for a shared link, or null for none.</summary>
    SharedPicture? Image,
    /// <summary>"website" for most pages, "article" for a news story.</summary>
    string Type = "website",
    /// <summary>Admin pages and pages that do not exist must stay out of search results.</summary>
    bool Index = true,
    int StatusCode = StatusCodes.Status200OK,
    /// <summary>
    /// The same facts in the form search engines read: see schema.org. A concert
    /// described this way can appear in the results as a date and a place,
    /// and not only as a link.
    /// </summary>
    JsonObject? Facts = null,
    /// <summary>Pictures the page is sure to need, so the browser need not wait for the script to ask.</summary>
    IReadOnlyList<PagePicture>? Pictures = null);

/// <summary>
/// The picture beside a shared link. With its size, because Facebook shows
/// nothing the first time a link is posted unless it is told how much room to
/// leave before it has fetched the picture.
/// </summary>
public sealed record SharedPicture(string Url, int Width, int Height);

/// <summary>A picture to fetch with the page, and the shape of screen it is meant for.</summary>
public sealed record PagePicture(string Url, string Media);
