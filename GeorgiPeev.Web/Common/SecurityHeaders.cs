using GeorgiPeev.Web.Features.Photos;
using Microsoft.Extensions.Options;

namespace GeorgiPeev.Web.Common;

/// <summary>
/// Tells the browser what our pages are allowed to do, so that it can refuse
/// the rest. Nothing here mends a hole; it is what stands behind the code on
/// the day somebody finds one.
/// </summary>
internal static class SecurityHeaders
{
    internal static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app)
    {
        var policy = Policy(app.ApplicationServices.GetRequiredService<IOptions<PhotoOptions>>().Value);

        return app.Use((context, next) =>
        {
            var headers = context.Response.Headers;
            headers.ContentSecurityPolicy = policy;
            // A file is what we say it is, whatever it looks like inside.
            headers.XContentTypeOptions = "nosniff";
            // Other sites learn that somebody came from here, not from which page.
            headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
            return next(context);
        });
    }

    private static string Policy(PhotoOptions photos)
    {
        // The pictures may live with Cloudflare; the thumbnails of the songs
        // come from YouTube, and so does the player.
        var pictures = photos is { UsesR2: true, R2: { } r2 }
            ? " " + new Uri(r2.PublicBaseUrl).GetLeftPart(UriPartial.Authority)
            : "";

        return string.Join("; ",
            "default-src 'self'",
            $"img-src 'self' data: blob: https://i.ytimg.com{pictures}",
            "frame-src https://www.youtube-nocookie.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            // Nobody may show this site inside their own and have Georgi press
            // buttons he cannot see.
            "frame-ancestors 'none'");
    }
}
