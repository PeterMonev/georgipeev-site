using System.Globalization;
using System.Text.Json.Nodes;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.Photos;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Seo;

/// <summary>
/// Decides what a URL is about. Mirrors the React router's routes — when a
/// route is added there, it is added here, or crawlers see the generic page.
/// Bulgarian only: the language lives in React state, not in the URL, so a
/// crawler has no way to ask for English.
/// </summary>
internal sealed class PageMetaResolver(AppDbContext db, IPhotoStorage storage, TimeProvider clock)
{
    private const string SiteName = "Георги Пеев";
    private const string SiteDescription =
        "Официалният сайт на певеца Георги Пеев: предстоящи концерти, новини и снимки.";

    /// <summary>Search results show about 160 characters; the rest is cut anyway.</summary>
    private const int DescriptionLength = 160;

    /// <summary>
    /// The first picture of the film on the home page, in its two shapes. The
    /// widths agree with shapeFor() in the client's projector.ts.
    /// </summary>
    private static readonly PagePicture[] Film =
    [
        new("/art/film/1/wide/ride-000.webp", "(min-aspect-ratio: 86/100)"),
        new("/art/film/1/tall/ride-000.webp", "(max-aspect-ratio: 859/1000)"),
    ];

    /// <summary>What a shared link shows until Georgi has published a photograph.</summary>
    internal static readonly SharedPicture FilmStill = new("/art/share.jpg", 1200, 630);

    private static readonly CultureInfo Bulgarian = CultureInfo.GetCultureInfo("bg-BG");
    private static readonly TimeZoneInfo Sofia = TimeZoneInfo.FindSystemTimeZoneById("Europe/Sofia");

    public async Task<PageMeta> ResolveAsync(PathString path, CancellationToken cancellationToken)
    {
        var segments = path.Value?.Trim('/').Split('/', StringSplitOptions.RemoveEmptyEntries) ?? [];

        return segments switch
        {
            [] => new PageMeta(
                SiteName,
                SiteDescription,
                await SiteImageAsync(cancellationToken),
                Facts: await SingerAsync(cancellationToken),
                Pictures: Film),

            ["concerts"] => new PageMeta($"Концерти — {SiteName}", "Предстоящите участия на Георги Пеев: дати, зали и билети.", await SiteImageAsync(cancellationToken)),
            ["concerts", var slug] => await ConcertAsync(slug, cancellationToken),

            ["news"] => new PageMeta($"Новини — {SiteName}", SiteDescription, await SiteImageAsync(cancellationToken)),
            ["news", var slug] => await StoryAsync(slug, cancellationToken),

            ["about"] => await AboutAsync(cancellationToken),

            ["songs"] => new PageMeta(
                $"Песни — {SiteName}",
                "Песните на Георги Пеев: видеа и записи.",
                await SiteImageAsync(cancellationToken)),

            ["contact"] => new PageMeta(
                $"Запитване за участие — {SiteName}",
                "Сватба, градски празник или фирмена вечер: попитайте Георги Пеев за свободна дата.",
                await SiteImageAsync(cancellationToken)),

            ["privacy"] => new PageMeta(
                $"Лични данни — {SiteName}",
                "Какво пази сайтът на Георги Пеев, когато изпратите запитване, защо и докога.",
                await SiteImageAsync(cancellationToken)),

            ["gallery"] => new PageMeta($"Галерия — {SiteName}", "Снимки от концерти, студио и кулиси.", await SiteImageAsync(cancellationToken)),

            // The admin is a private tool. It must never appear in a search result.
            ["admin", ..] => new PageMeta("Админ", "", null, Index: false),

            _ => NotFound(),
        };
    }

    /// <summary>
    /// The biography page. Its description is the opening of the biography
    /// itself, which is what a search result should show -- and the site
    /// description only while nothing has been written.
    /// </summary>
    private async Task<PageMeta> AboutAsync(CancellationToken cancellationToken)
    {
        var bio = await db.Profile
            .AsNoTracking()
            .Select(p => p.Bio.Bg)
            .FirstOrDefaultAsync(cancellationToken);

        return new PageMeta(
            $"За мен — {SiteName}",
            string.IsNullOrWhiteSpace(bio) ? SiteDescription : Shorten(bio),
            await SiteImageAsync(cancellationToken),
            Type: "profile",
            Facts: await SingerAsync(cancellationToken));
    }

    /// <summary>
    /// Who he is, for search engines. Only what the site itself says: his name,
    /// what he does, and the addresses he has chosen to publish.
    /// </summary>
    private async Task<JsonObject> SingerAsync(CancellationToken cancellationToken)
    {
        var profile = await db.Profile.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        var links = profile is null ? [] : AboutEndpoints.LinksOf(profile);

        var singer = Singer();
        singer["@context"] = "https://schema.org";
        if (links.Count > 0)
        {
            singer["sameAs"] = new JsonArray([.. links.Select(link => JsonValue.Create(link.Url))]);
        }

        return singer;
    }

    private static JsonObject Singer() => new()
    {
        ["@type"] = "Person",
        ["name"] = SiteName,
        ["alternateName"] = "Georgi Peev",
        ["jobTitle"] = "Певец",
    };

    private async Task<PageMeta> ConcertAsync(string slug, CancellationToken cancellationToken)
    {
        var concert = await db.Concerts
            .AsNoTracking()
            .Where(c => c.IsPublished && c.Slug == slug)
            .Select(c => new { c.Venue.Bg, City = c.City.Bg, c.StartsAt, Note = c.Note.Bg, Description = c.Description.Bg, c.TicketUrl })
            .FirstOrDefaultAsync(cancellationToken);

        if (concert is null)
        {
            return NotFound();
        }

        var starts = TimeZoneInfo.ConvertTime(concert.StartsAt, Sofia);
        var when = starts.ToString("d MMMM yyyy, HH:mm", Bulgarian);
        var description = Shorten($"{when} — {concert.City}. {FirstNonEmpty(concert.Description, concert.Note)}");

        var facts = new JsonObject
        {
            ["@context"] = "https://schema.org",
            ["@type"] = "MusicEvent",
            ["name"] = $"{SiteName} — {concert.Bg}",
            ["description"] = description,
            // With the offset of Sofia on that day, and not in UTC: the search
            // result shows the hour that is printed on the ticket.
            ["startDate"] = starts.ToString("yyyy-MM-dd'T'HH:mm:sszzz", CultureInfo.InvariantCulture),
            ["eventStatus"] = "https://schema.org/EventScheduled",
            ["eventAttendanceMode"] = "https://schema.org/OfflineEventAttendanceMode",
            ["location"] = new JsonObject
            {
                ["@type"] = "Place",
                ["name"] = concert.Bg,
                ["address"] = concert.City,
            },
            ["performer"] = Singer(),
        };
        if (concert.TicketUrl is { } tickets)
        {
            facts["offers"] = new JsonObject { ["@type"] = "Offer", ["url"] = tickets };
        }

        return new PageMeta(
            $"{concert.Bg}, {concert.City} — {SiteName}",
            description,
            // The ticket itself. The version changes with what is printed on it.
            new SharedPicture(
                $"/concerts/{slug}/ticket.jpg?v={TicketPicture.VersionOf(concert.StartsAt, concert.Bg, concert.City, concert.Note)}",
                TicketPicture.Width,
                TicketPicture.Height),
            Facts: facts);
    }

    private async Task<PageMeta> StoryAsync(string slug, CancellationToken cancellationToken)
    {
        // The same condition as in NewsEndpoints: a story with tomorrow's date
        // is not news yet, and a crawler must not be the first to read it.
        var now = clock.GetUtcNow();
        var story = await db.News
            .AsNoTracking()
            .Where(n => n.IsPublished && n.PublishedAt <= now && n.Slug == slug)
            .Select(n => new { Title = n.Title.Bg, Summary = n.Summary.Bg })
            .FirstOrDefaultAsync(cancellationToken);

        if (story is null)
        {
            return NotFound();
        }

        return new PageMeta(
            $"{story.Title} — {SiteName}",
            Shorten(story.Summary),
            await SiteImageAsync(cancellationToken),
            Type: "article");
    }

    /// <summary>
    /// The first picture in the gallery stands for the site wherever a page
    /// has no picture of its own. Georgi chooses it by putting it first.
    /// </summary>
    private async Task<SharedPicture> SiteImageAsync(CancellationToken cancellationToken)
    {
        var photo = await db.Photos
            .AsNoTracking()
            .Where(p => p.IsPublished)
            .OrderBy(p => p.SortOrder)
            .ThenBy(p => p.CreatedUtc)
            .Select(p => new { p.Id, p.Width, p.Height })
            .FirstOrDefaultAsync(cancellationToken);

        return photo is null
            ? FilmStill
            : new SharedPicture(storage.UrlFor(PhotoProcessor.KeyFor(photo.Id, PhotoProcessor.Sizes[^1])), photo.Width, photo.Height);
    }

    /// <summary>A real 404: the status tells crawlers to drop the URL, the React app still renders its own message.</summary>
    private static PageMeta NotFound() =>
        new("Страницата я няма", "", null, Index: false, StatusCode: StatusCodes.Status404NotFound);

    private static string FirstNonEmpty(string first, string second) => first != "" ? first : second;

    private static string Shorten(string text)
    {
        var flat = string.Join(' ', text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        return flat.Length <= DescriptionLength ? flat : flat[..(DescriptionLength - 1)].TrimEnd() + "…";
    }
}
