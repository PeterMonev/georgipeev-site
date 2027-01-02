using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Site;

/// <summary>The photograph for a spot, or null to leave it to the gallery.</summary>
public sealed record PlaceInput(Guid? PhotoId);

internal static class SiteEndpoints
{
    internal static IEndpointRouteBuilder MapSiteEndpoints(this IEndpointRouteBuilder routes)
    {
        // Every page already carries this answer: see SeoHtml. It is asked for
        // by the admin, and by a page served by Vite while developing.
        routes.MapGet("/api/site", ReadAsync)
            .WithTags("Site")
            .WithName("GetSite")
            .WithSummary("The texts and the placed photographs that differ from the first ones.");

        var admin = routes.MapGroup("/api/admin/site")
            .WithTags("Site (admin)")
            .RequireAuthorization();

        admin.MapPut("/words", SaveWordsAsync).WithName("SaveSiteWords");
        admin.MapPut("/photos/{place}", PlaceAsync).WithName("PlaceSitePhoto");

        return routes;
    }

    private static async Task<Ok<SiteView>> ReadAsync(
        SiteReader reader, HttpResponse response, CancellationToken cancellationToken)
    {
        response.Headers.CacheControl = "no-store";
        return TypedResults.Ok(await reader.ReadAsync(cancellationToken));
    }

    /// <summary>
    /// Only the texts that were changed are sent, so two open tabs with
    /// different pages in them do not undo each other. Null, or the first text
    /// itself, puts the first one back. All of them are saved or none.
    /// </summary>
    private static async Task<Results<Ok<SiteView>, ValidationProblem>> SaveWordsAsync(
        Dictionary<string, Localized?> input,
        AppDbContext db,
        SiteReader reader,
        CancellationToken cancellationToken)
    {
        var texts = input.ToDictionary(
            one => one.Key,
            one => one.Value is null ? null : new Localized(one.Value.Bg.Trim(), one.Value.En.Trim()));

        var refused = texts
            .Select(one => (one.Key, Code: SiteCatalog.Refuse(one.Key, one.Value ?? new Localized("-", ""))))
            .Where(one => one.Code is not null)
            .ToDictionary(one => one.Key, one => new[] { one.Code! });
        if (refused.Count > 0)
        {
            return TypedResults.ValidationProblem(refused);
        }

        var keys = texts.Keys.ToArray();
        var changed = await db.SiteWords.Where(w => keys.Contains(w.Key)).ToDictionaryAsync(w => w.Key, cancellationToken);

        foreach (var (key, text) in texts)
        {
            var first = SiteCatalog.Words[key];
            var isFirst = text is null || (text.Bg == first.Bg && text.En == first.En);

            if (changed.TryGetValue(key, out var row))
            {
                if (isFirst)
                {
                    db.SiteWords.Remove(row);
                }
                else
                {
                    row.Text = text!;
                }
            }
            else if (!isFirst)
            {
                db.SiteWords.Add(new SiteWord { Key = key, Text = text! });
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await reader.ReadAgainAsync(cancellationToken));
    }

    private static async Task<Results<Ok<SiteView>, NotFound>> PlaceAsync(
        string place,
        PlaceInput input,
        AppDbContext db,
        SiteReader reader,
        CancellationToken cancellationToken)
    {
        if (!SiteCatalog.Places.Contains(place)
            || (input.PhotoId is { } id && !await db.Photos.AnyAsync(p => p.Id == id, cancellationToken)))
        {
            return TypedResults.NotFound();
        }

        var row = await db.SitePhotos.FirstOrDefaultAsync(p => p.Place == place, cancellationToken);
        if (input.PhotoId is not { } photoId)
        {
            if (row is not null)
            {
                db.SitePhotos.Remove(row);
            }
        }
        else if (row is null)
        {
            db.SitePhotos.Add(new SitePhoto { Place = place, PhotoId = photoId });
        }
        else
        {
            row.PhotoId = photoId;
        }

        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await reader.ReadAgainAsync(cancellationToken));
    }
}
