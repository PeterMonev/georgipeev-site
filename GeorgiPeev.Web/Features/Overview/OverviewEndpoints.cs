using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.Enquiries;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Overview;

internal static class OverviewEndpoints
{
    internal static IEndpointRouteBuilder MapOverviewEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/admin/overview", GetAsync)
            .WithName("GetAdminOverview")
            .WithTags("Overview (admin)")
            .RequireAuthorization();

        return routes;
    }

    /// <summary>
    /// One request instead of six lists. The page wants a handful of numbers
    /// and two rows, and it is opened from a telephone more often than not.
    /// </summary>
    private static async Task<Ok<AdminOverview>> GetAsync(
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();

        var next = await db.Concerts
            .AsNoTracking()
            .Where(c => c.IsPublished && c.StartsAt >= now)
            .OrderBy(c => c.StartsAt)
            .Select(c => new NextConcert(c.Id, c.Slug, c.StartsAt, c.Venue.Bg, c.City.Bg, c.TicketUrl))
            .FirstOrDefaultAsync(cancellationToken);

        // Flags rather than texts come back, except where the rule about the
        // missing English needs them: it is C#, and there is only one of it.
        var concerts = await db.Concerts
            .AsNoTracking()
            .Select(c => new
            {
                c.IsPublished,
                IsAhead = c.StartsAt >= now,
                Unfinished = Localized.AwaitsEnglish(c.Venue, c.City, c.Note, c.Description),
            })
            .ToListAsync(cancellationToken);

        var news = await db.News
            .AsNoTracking()
            .Select(n => new Row(n.IsPublished, Localized.AwaitsEnglish(n.Title, n.Summary, n.Body)))
            .ToListAsync(cancellationToken);

        var songs = await db.Songs
            .AsNoTracking()
            .Select(s => new Row(s.IsPublished, Localized.AwaitsEnglish(s.Title)))
            .ToListAsync(cancellationToken);

        var photos = await db.Photos
            .AsNoTracking()
            .Select(p => new Row(p.IsPublished, p.Alt.Bg == ""))
            .ToListAsync(cancellationToken);

        var unread = await db.Enquiries.CountAsync(e => !e.IsRead, cancellationToken);
        var newest = await db.Enquiries
            .AsNoTracking()
            .Where(e => !e.IsRead)
            .OrderByDescending(e => e.CreatedUtc)
            .Select(e => new EnquiryItem(
                e.Id, e.Name, e.Email, e.Phone, e.EventDate, e.Message, e.IsRead, e.CreatedUtc))
            .FirstOrDefaultAsync(cancellationToken);

        var profile = await db.Profile.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        string?[] links = profile is null
            ? []
            : [profile.SpotifyUrl, profile.AppleMusicUrl, profile.YouTubeUrl, profile.InstagramUrl, profile.FacebookUrl];

        return TypedResults.Ok(new AdminOverview(
            next,
            concerts.Count(c => c.IsPublished && c.IsAhead),
            // A concert that has been is not worth translating any more.
            Count(concerts.Select(c => new Row(c.IsPublished, c.IsAhead && c.Unfinished))),
            Count(news),
            Count(songs),
            Count(photos),
            unread,
            newest,
            new ProfileProgress(
                HasBio: profile is { Bio.Bg.Length: > 0 },
                HasEnglishBio: profile is { Bio.En.Length: > 0 },
                Links: links.Count(link => link is not null))));
    }

    private sealed record Row(bool IsPublished, bool Unfinished);

    private static Tally Count(IEnumerable<Row> rows)
    {
        var all = rows.ToList();
        return new Tally(
            Published: all.Count(r => r.IsPublished),
            Drafts: all.Count(r => !r.IsPublished),
            Unfinished: all.Count(r => r.IsPublished && r.Unfinished));
    }
}
