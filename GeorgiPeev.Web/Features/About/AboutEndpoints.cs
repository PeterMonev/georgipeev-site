using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.About;

internal static class AboutEndpoints
{
    internal static IEndpointRouteBuilder MapAboutEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/about", GetAsync)
            .WithTags("About")
            .WithName("GetAbout")
            .WithSummary("The biography in one language, and the links that are set.");

        return routes;
    }

    private static async Task<Ok<AboutView>> GetAsync(
        AppDbContext db,
        string? lang,
        CancellationToken cancellationToken)
    {
        var english = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);

        var profile = await db.Profile
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        if (profile is null)
        {
            // Before Georgi has written anything. The page knows how to show
            // nothing; it does not need a 404 to work that out.
            return TypedResults.Ok(new AboutView("", []));
        }

        // English is optional across the whole site: an empty translation falls
        // back to the Bulgarian rather than leaving a visitor with a blank page.
        var bio = english && profile.Bio.En != "" ? profile.Bio.En : profile.Bio.Bg;

        return TypedResults.Ok(new AboutView(bio, LinksOf(profile)));
    }

    /// <summary>
    /// The links that have an address, in the order they are shown: music
    /// first, because that is what the site is for.
    /// </summary>
    internal static List<ProfileLink> LinksOf(SiteProfile profile) =>
        new (string Kind, string? Url)[]
            {
                ("spotify", profile.SpotifyUrl),
                ("appleMusic", profile.AppleMusicUrl),
                ("youTube", profile.YouTubeUrl),
                ("instagram", profile.InstagramUrl),
                ("facebook", profile.FacebookUrl),
            }
            .Where(l => !string.IsNullOrWhiteSpace(l.Url))
            .Select(l => new ProfileLink(l.Kind, l.Url!))
            .ToList();
}
