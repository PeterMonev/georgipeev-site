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
}
