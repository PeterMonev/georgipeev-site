using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Songs;

internal static class SongAdminEndpoints
{
    internal static IEndpointRouteBuilder MapSongAdminEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/songs")
            .WithTags("Songs (admin)")
            .RequireAuthorization();

        group.MapGet("/", ListAsync).WithName("ListAdminSongs");
        group.MapGet("/{id:guid}", GetAsync).WithName("GetAdminSong");
        group.MapPost("/", CreateAsync).WithName("CreateSong");
        group.MapPut("/order", ReorderAsync).WithName("ReorderSongs");
        group.MapPut("/{id:guid}", UpdateAsync).WithName("UpdateSong");
        group.MapPut("/{id:guid}/published", PublishAsync).WithName("PublishSong");
        group.MapPut("/{id:guid}/move", MoveAsync).WithName("MoveSong");
        group.MapDelete("/{id:guid}", DeleteAsync).WithName("DeleteSong");

        return routes;
    }

    private static async Task<Ok<List<SongAdminListItem>>> ListAsync(
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var songs = await db.Songs
            .AsNoTracking()
            .OrderBy(s => s.SortOrder)
            .ThenBy(s => s.CreatedUtc)
            .Select(s => new SongAdminListItem(
                s.Id, s.Title.Bg, s.YouTubeId, s.Year, s.SortOrder,
                Localized.AwaitsEnglish(s.Title), s.IsPublished))
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(songs);
    }

    private static async Task<Results<Ok<SongAdminDetail>, NotFound>> GetAsync(
        Guid id,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var song = await db.Songs
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new SongAdminDetail(
                s.Id, s.Title, s.YouTubeId, s.SpotifyUrl, s.Year,
                s.SortOrder, s.IsPublished, EF.Property<uint>(s, "xmin")))
            .FirstOrDefaultAsync(cancellationToken);

        return song is null ? TypedResults.NotFound() : TypedResults.Ok(song);
    }

    private static async Task<Results<CreatedAtRoute<SongAdminDetail>, ValidationProblem>> CreateAsync(
        SongInput input,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        // A new song goes last. Georgi moves it where he wants it afterwards,
        // which is one decision at a time instead of a number to guess at.
        var last = await db.Songs.MaxAsync(s => (int?)s.SortOrder, cancellationToken) ?? 0;

        var song = new Song
        {
            Title = input.Title,
            YouTubeId = IdOf(input),
            SortOrder = last + 1,
            CreatedUtc = clock.GetUtcNow(),
        };
        Apply(song, input);

        db.Songs.Add(song);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.CreatedAtRoute(
            ToDetail(db, song), "GetAdminSong", new { id = song.Id });
    }

    private static async Task<Results<Ok<SongAdminDetail>, NotFound, Conflict, ValidationProblem>> UpdateAsync(
        Guid id,
        SongInput input,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var song = await db.Songs.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (song is null)
        {
            return TypedResults.NotFound();
        }

        db.Entry(song).Property<uint>("xmin").OriginalValue = input.Version;

        Apply(song, input);
        song.UpdatedUtc = clock.GetUtcNow();

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Conflict();
        }

        return TypedResults.Ok(ToDetail(db, song));
    }

    /// <summary>The switch in the list. One column, and the last press of it decides.</summary>
    private static async Task<Results<NoContent, NotFound>> PublishAsync(
        Guid id,
        bool published,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var changed = await db.Songs
            .Where(s => s.Id == id)
            .ExecuteUpdateAsync(
                s => s.SetProperty(x => x.IsPublished, published).SetProperty(x => x.UpdatedUtc, now),
                cancellationToken);

        return changed == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    /// <summary>
    /// The order after a song was dragged, which can pass several others at
    /// once. The songs sent share out the places they already hold between
    /// them, so one the browser did not know about keeps its own.
    /// </summary>
    private static async Task<NoContent> ReorderAsync(
        Guid[] ids,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var songs = await db.Songs
            .Where(s => ids.Contains(s.Id))
            .ToListAsync(cancellationToken);

        var places = songs.Select(s => s.SortOrder).Order().ToList();
        foreach (var (song, place) in songs.OrderBy(s => Array.IndexOf(ids, s.Id)).Zip(places))
        {
            song.SortOrder = place;
        }

        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    /// <summary>
    /// Swaps a song with its neighbour.
    ///
    /// Two rows change and nothing else moves, so the order cannot drift the
    /// way renumbering a whole list can when two people save at once.
    /// </summary>
    private static async Task<Results<NoContent, NotFound>> MoveAsync(
        Guid id,
        bool up,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var song = await db.Songs.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (song is null)
        {
            return TypedResults.NotFound();
        }

        var neighbour = up
            ? await db.Songs
                .Where(s => s.SortOrder < song.SortOrder)
                .OrderByDescending(s => s.SortOrder)
                .FirstOrDefaultAsync(cancellationToken)
            : await db.Songs
                .Where(s => s.SortOrder > song.SortOrder)
                .OrderBy(s => s.SortOrder)
                .FirstOrDefaultAsync(cancellationToken);

        // Already at the end it is being moved towards: nothing to do, and
        // nothing wrong either.
        if (neighbour is null)
        {
            return TypedResults.NoContent();
        }

        (song.SortOrder, neighbour.SortOrder) = (neighbour.SortOrder, song.SortOrder);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Guid id,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var deleted = await db.Songs
            .Where(s => s.Id == id)
            .ExecuteDeleteAsync(cancellationToken);

        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static void Apply(Song song, SongInput input)
    {
        song.Title = input.Title;
        song.YouTubeId = IdOf(input);
        song.SpotifyUrl = string.IsNullOrWhiteSpace(input.SpotifyUrl) ? null : input.SpotifyUrl.Trim();
        song.Year = input.Year;
        song.IsPublished = input.IsPublished;
    }

    /// <summary>
    /// The validator has already agreed there is an id in there; this reads it
    /// out. If that ever stops being true the song keeps whatever it had,
    /// rather than being saved pointing at nothing.
    /// </summary>
    private static string IdOf(SongInput input) =>
        YouTubeRef.TryParse(input.YouTube, out var id) ? id : input.YouTube.Trim();

    private static SongAdminDetail ToDetail(AppDbContext db, Song s) => new(
        s.Id, s.Title, s.YouTubeId, s.SpotifyUrl, s.Year, s.SortOrder, s.IsPublished,
        db.Entry(s).Property<uint>("xmin").CurrentValue);
}
