using GeorgiPeev.Web.Features.Site;
using Microsoft.Extensions.FileProviders;

namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// The reason the site is one process. Every address that is not an API
/// route or a file gets index.html — but with the title, description and
/// picture of that address already in it. A crawler that never runs
/// JavaScript still sees a real page; the React app then takes over.
/// </summary>
internal static class SeoEndpoints
{
    internal static IEndpointRouteBuilder MapSeoFallback(this IEndpointRouteBuilder routes)
    {
        // The default fallback pattern skips anything that looks like a file,
        // so a missing /assets/app.js is a 404, not a page.
        routes.MapFallback(RenderAsync);
        return routes;
    }

    private static async Task RenderAsync(
        HttpContext context,
        PageMetaResolver resolver,
        SiteReader reader,
        IWebHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        var request = context.Request;
        var response = context.Response;

        // An unknown API route is an API error, never a page.
        if (request.Path.StartsWithSegments("/api"))
        {
            response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        // Read on every request rather than cached: the file is a kilobyte, the
        // OS caches it anyway, and a new deploy is picked up with no restart.
        var file = environment.WebRootFileProvider.GetFileInfo("index.html");
        if (!file.Exists)
        {
            response.StatusCode = StatusCodes.Status404NotFound;
            await response.WriteAsync("index.html is not built. Run `npm run build` in client/.", cancellationToken);
            return;
        }

        var meta = await resolver.ResolveAsync(request.Path, cancellationToken);
        var origin = $"{request.Scheme}://{request.Host}{request.PathBase}";

        // One page, one address: /concerts/ is /concerts.
        var address = origin + "/" + request.Path.Value?.Trim('/');

        // Storage hands back a path for the disk and a full URL for R2. A
        // shared link needs the full form either way.
        var image = meta.Image is { } picture && picture.Url.StartsWith('/')
            ? picture with { Url = origin + picture.Url }
            : meta.Image;

        // Search engines want the picture among the facts too, and the address
        // of the page: both are known only here, where the host is.
        if (meta.Facts is { } facts)
        {
            facts["url"] = address;
            // A record player is a good picture for a link and a wrong one for
            // the question of what the singer looks like.
            if (image is not null && meta.Image != PageMetaResolver.FilmStill)
            {
                facts["image"] = image.Url;
            }
        }

        var html = SeoHtml.Render(await ReadAsync(file, cancellationToken), meta with { Image = image }, address, await reader.ReadAsync(cancellationToken));

        response.StatusCode = meta.StatusCode;
        response.ContentType = "text/html; charset=utf-8";
        // The page changes with every deploy and with every edit in the admin.
        response.Headers.CacheControl = "no-cache";
        await response.WriteAsync(html, cancellationToken);
    }

    private static async Task<string> ReadAsync(IFileInfo file, CancellationToken cancellationToken)
    {
        await using var stream = file.CreateReadStream();
        using var reader = new StreamReader(stream);
        return await reader.ReadToEndAsync(cancellationToken);
    }
}
