using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.Site;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Concerts;

/// <summary>
/// Routes for the concerts feature. Program.cs calls MapConcertEndpoints and
/// stays a table of contents instead of growing into a list of every route in
/// the application.
/// </summary>
internal static class ConcertEndpoints
{
    internal static IEndpointRouteBuilder MapConcertEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/concerts").WithTags("Concerts");

        group.MapGet("/", GetUpcomingAsync)
            .WithName("GetUpcomingConcerts")
            .WithSummary("Published concerts that have not happened yet, soonest first.");

        group.MapGet("/{slug}", GetBySlugAsync)
            .WithName("GetConcertBySlug")
            .WithSummary("One published concert by its slug, past or future.");

        group.MapGet("/{slug}/calendar.ics", CalendarAsync)
            .WithName("GetConcertCalendar")
            .WithSummary("The concert as a file every calendar can open.");

        // Not under /api with the rest: robots.txt asks crawlers to stay out of
        // there, and this is made for the crawlers of Facebook and Viber.
        routes.MapGet("/concerts/{slug}/ticket.jpg", TicketAsync)
            .WithName("GetConcertTicketPicture")
            .WithTags("Concerts")
            .WithSummary("The ticket as a picture, shown next to a shared link.");

        return routes;
    }

    private static async Task<Results<FileContentHttpResult, NotFound>> TicketAsync(
        string slug,
        AppDbContext db,
        TicketPicture tickets,
        SiteReader reader,
        HttpContext context,
        string? lang,
        CancellationToken cancellationToken)
    {
        var found = await GetBySlugAsync(slug, db, lang, cancellationToken);
        if (found.Result is not Ok<ConcertDetail> { Value: { } concert })
        {
            return TypedResults.NotFound();
        }

        var english = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);
        context.Response.Headers.CacheControl = "public,max-age=86400";
        return TypedResults.Bytes(tickets.For(concert, english, await NameAsync(reader, english, cancellationToken)), "image/jpeg");
    }

    private static async Task<Results<ContentHttpResult, NotFound>> CalendarAsync(
        string slug,
        AppDbContext db,
        TimeProvider clock,
        SiteReader reader,
        string? lang,
        CancellationToken cancellationToken)
    {
        // The same reader the page uses, so the file can never disagree with
        // what is on the screen above the button.
        var found = await GetBySlugAsync(slug, db, lang, cancellationToken);
        if (found.Result is not Ok<ConcertDetail> { Value: { } concert })
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Text(
            ConcertCalendar.For(concert, clock.GetUtcNow(), await NameAsync(reader, english: false, cancellationToken)),
            "text/calendar; charset=utf-8");
    }

    private static async Task<string> NameAsync(SiteReader reader, bool english, CancellationToken cancellationToken)
    {
        var site = await reader.ReadAsync(cancellationToken);
        return english ? site.SayInEnglish("site.name") : site.Say("site.name");
    }

    /// <summary>
    /// The returned type is Ok&lt;List&lt;T&gt;&gt; rather than IResult on purpose: it makes the
    /// method callable from a unit test without spinning up HTTP, and it lets
    /// OpenAPI describe the response without us writing it out by hand.
    /// </summary>
    private static async Task<Ok<List<ConcertListItem>>> GetUpcomingAsync(
        AppDbContext db,
        TimeProvider clock,
        string? lang,
        CancellationToken cancellationToken)
    {
        var english = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);
        var now = clock.GetUtcNow();

        var concerts = await db.Concerts
            // Read-only query: skipping the change tracker avoids building a
            // graph of entities nobody is going to modify.
            .AsNoTracking()
            .Where(c => c.IsPublished && c.StartsAt >= now)
            .OrderBy(c => c.StartsAt)
            // Projecting into the DTO inside the query means SQL selects only
            // these columns. Mapping after ToListAsync would fetch every one.
            // English is optional in the admin, so an empty English text
            // falls back to the Bulgarian one rather than to a blank.
            .Select(c => new ConcertListItem(
                c.Slug,
                c.StartsAt,
                english && c.Venue.En != "" ? c.Venue.En : c.Venue.Bg,
                english && c.City.En != "" ? c.City.En : c.City.Bg,
                english && c.Note.En != "" ? c.Note.En : c.Note.Bg,
                c.TicketUrl))
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(concerts);
    }

    /// <summary>
    /// Note the return type: Results&lt;Ok&lt;T&gt;, NotFound&gt; is a union. The method can
    /// return one of exactly two things, and the compiler enforces it — the same
    /// idea as the discriminated union on the TypeScript side.
    ///
    /// Unlike the list, this does not filter by date: a concert that has already
    /// happened still has a page, and links to it must keep working.
    /// </summary>
    private static async Task<Results<Ok<ConcertDetail>, NotFound>> GetBySlugAsync(
        string slug,
        AppDbContext db,
        string? lang,
        CancellationToken cancellationToken)
    {
        var english = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);

        var concert = await db.Concerts
            .AsNoTracking()
            .Where(c => c.IsPublished && c.Slug == slug)
            .Select(c => new ConcertDetail(
                c.Slug,
                c.StartsAt,
                english && c.Venue.En != "" ? c.Venue.En : c.Venue.Bg,
                english && c.City.En != "" ? c.City.En : c.City.Bg,
                english && c.Note.En != "" ? c.Note.En : c.Note.Bg,
                english && c.Description.En != "" ? c.Description.En : c.Description.Bg,
                c.TicketUrl))
            // FirstOrDefault, not Single: Single asks the database for two rows
            // to prove there is only one. The unique index on slug already
            // guarantees that, so the second read would be pure waste.
            .FirstOrDefaultAsync(cancellationToken);

        return concert is null
            ? TypedResults.NotFound()
            : TypedResults.Ok(concert);
    }
}
