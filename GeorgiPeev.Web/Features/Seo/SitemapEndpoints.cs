using System.Globalization;
using System.Security;
using System.Text;
using GeorgiPeev.Web.Data;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// The two files a crawler looks for before it looks at anything else.
///
/// Every page already carries its own title and description. That only helps
/// once a crawler knows the page exists — and the site is one HTML file with
/// addresses invented in the browser, so there is nothing to follow from the
/// outside except what is listed here.
/// </summary>
internal static class SitemapEndpoints
{
    internal static IEndpointRouteBuilder MapSitemapEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/sitemap.xml", SitemapAsync)
            .WithTags("SEO")
            .WithName("Sitemap")
            .ExcludeFromDescription();

        routes.MapGet("/robots.txt", Robots)
            .WithTags("SEO")
            .WithName("Robots")
            .ExcludeFromDescription();

        return routes;
    }

    /// <summary>
    /// The pages that always exist, whatever is in the database.
    /// Ordered as a visitor meets them, which is also roughly their importance.
    /// </summary>
    private static readonly string[] FixedPages =
        ["", "concerts", "news", "songs", "gallery", "about", "contact", "privacy"];

    private static async Task SitemapAsync(
        HttpContext context,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        // Taken from the request rather than from configuration: the site
        // answers on a Render address today and on its own domain later, and
        // neither is worth a setting that can be forgotten. UseForwardedHeaders
        // has already put the real scheme and host here.
        var origin = $"{context.Request.Scheme}://{context.Request.Host}";
        var now = clock.GetUtcNow();

        var concerts = await db.Concerts
            .AsNoTracking()
            .Where(c => c.IsPublished)
            .Select(c => new { c.Slug, Changed = c.UpdatedUtc ?? c.CreatedUtc })
            .ToListAsync(cancellationToken);

        var stories = await db.News
            .AsNoTracking()
            // The same rule as the public list: a story dated tomorrow is
            // scheduled, and a crawler must not be sent to it today.
            .Where(n => n.IsPublished && n.PublishedAt <= now)
            .Select(n => new { n.Slug, Changed = n.UpdatedUtc ?? n.CreatedUtc })
            .ToListAsync(cancellationToken);

        var xml = new StringBuilder();
        xml.Append("""<?xml version="1.0" encoding="UTF-8"?>""");
        xml.Append("""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">""");

        foreach (var page in FixedPages)
        {
            Append(xml, $"{origin}/{page}", changed: null);
        }

        foreach (var concert in concerts)
        {
            Append(xml, $"{origin}/concerts/{Escape(concert.Slug)}", concert.Changed);
        }

        foreach (var story in stories)
        {
            Append(xml, $"{origin}/news/{Escape(story.Slug)}", story.Changed);
        }

        xml.Append("</urlset>");

        context.Response.ContentType = "application/xml; charset=utf-8";
        // Worth re-reading often: concerts are the part of this site that
        // expires, and a day-old sitemap can point at a concert that has been.
        context.Response.Headers.CacheControl = "public,max-age=3600";
        await context.Response.WriteAsync(xml.ToString(), cancellationToken);
    }

    private static void Append(StringBuilder xml, string location, DateTimeOffset? changed)
    {
        xml.Append("<url><loc>");
        // The address can hold characters that mean something in XML. A slug
        // never does today, but a sitemap that breaks a parser is a sitemap
        // nobody reads, and the cost of being sure is one call.
        xml.Append(SecurityElement.Escape(location));
        xml.Append("</loc>");

        if (changed is not null)
        {
            xml.Append("<lastmod>");
            // W3C date, which is what the schema asks for.
            xml.Append(changed.Value.UtcDateTime.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
            xml.Append("</lastmod>");
        }

        xml.Append("</url>");
    }

    private static string Escape(string slug) => Uri.EscapeDataString(slug);

    private static Microsoft.AspNetCore.Http.HttpResults.ContentHttpResult Robots(HttpContext context)
    {
        var origin = $"{context.Request.Scheme}://{context.Request.Host}";

        // The admin is a private tool behind a password. It is listed here
        // anyway: a crawler that cannot sign in would otherwise spend its
        // visits on pages that answer nothing, and every one of those is a
        // page of Georgi's it did not read.
        return TypedResults.Text(
            $"""
            User-agent: *
            Disallow: /admin
            Disallow: /api/

            Sitemap: {origin}/sitemap.xml

            """,
            "text/plain; charset=utf-8");
    }
}

