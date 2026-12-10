namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// What a crawler learns about a page before any JavaScript runs: the
/// title in the tab and in search results, the description under it, the
/// picture Facebook and Viber show next to a shared link.
/// </summary>
public sealed record PageMeta(
    string Title,
    string Description,
    /// <summary>Absolute URL of the picture for a shared link, or null for none.</summary>
    string? ImageUrl,
    /// <summary>"website" for most pages, "article" for a news story.</summary>
    string Type = "website",
    /// <summary>Admin pages and pages that do not exist must stay out of search results.</summary>
    bool Index = true,
    int StatusCode = StatusCodes.Status200OK);
