using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Songs;

internal static class SongEndpoints
{
    internal static IEndpointRouteBuilder MapSongEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/songs", GetPublishedAsync)
            .WithTags("Songs")
            .WithName("GetSongs")
            .WithSummary("Published songs, in Georgi's own order.");

        routes.MapGet("/api/songs/{youTubeId}/still.jpg", GetStillAsync)
            .WithTags("Songs")
            .WithName("GetSongStill")
            .WithSummary("The picture from a song's video.");

        return routes;
    }

    private static async Task<Ok<List<SongItem>>> GetPublishedAsync(
        AppDbContext db,
        string? lang,
        CancellationToken cancellationToken)
    {
        var english = string.Equals(lang, "en", StringComparison.OrdinalIgnoreCase);

        var songs = await db.Songs
            .AsNoTracking()
            .Where(s => s.IsPublished)
            .OrderBy(s => s.SortOrder)
            .ThenBy(s => s.CreatedUtc)
            .Select(s => new SongItem(
                english && s.Title.En != "" ? s.Title.En : s.Title.Bg,
                s.YouTubeId,
                s.SpotifyUrl,
                s.Year))
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(songs);
    }

    private static async Task<Results<FileContentHttpResult, NotFound>> GetStillAsync(
        string youTubeId,
        HttpResponse response,
        SongStills stills,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        // Only for the songs of this site: otherwise anybody could have the
        // server fetch, and keep, the picture of any video there is.
        if (!stills.TryGetKept(youTubeId, out var picture)
            && await db.Songs.AnyAsync(s => s.YouTubeId == youTubeId, cancellationToken))
        {
            picture = await stills.FetchAsync(youTubeId, cancellationToken);
        }

        if (picture is null)
        {
            response.Headers.CacheControl = "no-store";
            return TypedResults.NotFound();
        }

        response.Headers.CacheControl = "public,max-age=604800";
        return TypedResults.Bytes(picture, "image/jpeg");
    }
}
