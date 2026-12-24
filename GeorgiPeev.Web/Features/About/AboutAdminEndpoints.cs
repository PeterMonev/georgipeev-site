using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.About;

internal static class AboutAdminEndpoints
{
    internal static IEndpointRouteBuilder MapAboutAdminEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/about")
            .WithTags("About (admin)")
            .RequireAuthorization();

        group.MapGet("/", GetAsync).WithName("GetAdminAbout");
        group.MapPut("/", SaveAsync).WithName("SaveAdminAbout");

        return routes;
    }

    private static async Task<Ok<AboutAdminDetail>> GetAsync(
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var profile = await db.Profile
            .AsNoTracking()
            .Select(p => new AboutAdminDetail(
                p.Bio, p.SpotifyUrl, p.AppleMusicUrl, p.YouTubeUrl,
                p.InstagramUrl, p.FacebookUrl, EF.Property<uint>(p, "xmin")))
            .FirstOrDefaultAsync(cancellationToken);

        // An empty form rather than a 404: there is always a profile to edit,
        // even before it has been written for the first time. Version 0 is how
        // the save below knows this is the first one.
        return TypedResults.Ok(profile ?? new AboutAdminDetail(
            new Localized("", ""), null, null, null, null, null, 0));
    }

    private static async Task<Results<Ok<AboutAdminDetail>, Conflict, ValidationProblem>> SaveAsync(
        AboutInput input,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var profile = await db.Profile.FirstOrDefaultAsync(cancellationToken);
        var isNew = profile is null;

        if (profile is null)
        {
            profile = new SiteProfile { Bio = input.Bio };
            db.Profile.Add(profile);
        }
        else
        {
            db.Entry(profile).Property<uint>("xmin").OriginalValue = input.Version;
        }

        Apply(profile, input);
        profile.UpdatedUtc = clock.GetUtcNow();

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Conflict();
        }
        catch (DbUpdateException) when (isNew)
        {
            // Two first saves at once: the other one won, and its row is the
            // profile. Nothing is lost that re-opening the form will not show.
            return TypedResults.Conflict();
        }

        return TypedResults.Ok(new AboutAdminDetail(
            profile.Bio, profile.SpotifyUrl, profile.AppleMusicUrl, profile.YouTubeUrl,
            profile.InstagramUrl, profile.FacebookUrl,
            db.Entry(profile).Property<uint>("xmin").CurrentValue));
    }

    private static void Apply(SiteProfile profile, AboutInput input)
    {
        profile.Bio = input.Bio;
        profile.SpotifyUrl = Trimmed(input.SpotifyUrl);
        profile.AppleMusicUrl = Trimmed(input.AppleMusicUrl);
        profile.YouTubeUrl = Trimmed(input.YouTubeUrl);
        profile.InstagramUrl = Trimmed(input.InstagramUrl);
        profile.FacebookUrl = Trimmed(input.FacebookUrl);
    }

    /// <summary>A cleared field arrives as an empty string; it is stored as nothing at all.</summary>
    private static string? Trimmed(string? url) =>
        string.IsNullOrWhiteSpace(url) ? null : url.Trim();
}
