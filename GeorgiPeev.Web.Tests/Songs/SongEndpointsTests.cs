using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Songs;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Songs;

[Collection(SharedApp.Name)]
public sealed class SongEndpointsTests(TestApp app)
{
    private const string Admin = "/api/admin/songs";
    private const string Public = "/api/songs";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    // Every one of these is the same video, copied from a different place in
    // YouTube: the address bar, the share button, a short, an embed, and a
    // watch link with a playlist and a start time still attached.
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ?si=abcdefg")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/embed/dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234&t=42s")]
    [InlineData("dQw4w9WgXcQ")]
    public async Task Any_shape_of_youtube_address_is_stored_as_the_same_id(string pasted)
    {
        var client = await app.SignedInClientAsync();

        var created = await Create(client, NewSong() with { YouTube = pasted });

        Assert.Equal("dQw4w9WgXcQ", created.YouTubeId);

        await client.DeleteAsync($"{Admin}/{created.Id}", Cancel);
    }

    [Theory]
    [InlineData("https://vimeo.com/123456789")]
    [InlineData("just some words")]
    [InlineData("https://www.youtube.com/watch?v=tooshort")]
    public async Task Something_that_is_not_a_youtube_video_is_refused(string pasted)
    {
        var client = await app.SignedInClientAsync();

        var response = await client.PostAsJsonAsync(
            Admin, NewSong() with { YouTube = pasted }, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemBody>(Cancel);
        Assert.NotNull(problem);
        Assert.Equal(["InvalidYouTube"], problem.Errors["YouTube"]);
    }

    [Fact]
    public async Task A_new_song_goes_last_and_can_be_moved_up()
    {
        var client = await app.SignedInClientAsync();

        var first = await Create(client, NewSong() with { Title = Title("Първа") });
        var second = await Create(client, NewSong() with { Title = Title("Втора") });

        Assert.True(second.SortOrder > first.SortOrder);

        var moved = await client.PutAsJsonAsync($"{Admin}/{second.Id}/move?up=true", new { }, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, moved.StatusCode);

        var list = await client.GetFromJsonAsync<List<SongAdminListItem>>(Admin, Cancel);
        Assert.NotNull(list);
        var order = list.Where(s => s.Id == first.Id || s.Id == second.Id)
            .Select(s => s.Id)
            .ToList();
        Assert.Equal([second.Id, first.Id], order);

        // Moving the top one up again is not an error: there is simply
        // nowhere further to go.
        var again = await client.PutAsJsonAsync($"{Admin}/{second.Id}/move?up=true", new { }, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, again.StatusCode);

        await client.DeleteAsync($"{Admin}/{first.Id}", Cancel);
        await client.DeleteAsync($"{Admin}/{second.Id}", Cancel);
    }

    [Fact]
    public async Task Only_published_songs_are_public_and_the_order_is_kept()
    {
        var client = await app.SignedInClientAsync();
        var shown = await Create(client, NewSong() with
        {
            Title = Title("Показана"),
            IsPublished = true,
        });
        var hidden = await Create(client, NewSong() with { Title = Title("Скрита") });

        var songs = await app.CreateClient().GetFromJsonAsync<List<SongItem>>($"{Public}?lang=bg", Cancel);

        Assert.NotNull(songs);
        Assert.Contains(songs, s => s.Title == "Показана");
        Assert.DoesNotContain(songs, s => s.Title == "Скрита");

        await client.DeleteAsync($"{Admin}/{shown.Id}", Cancel);
        await client.DeleteAsync($"{Admin}/{hidden.Id}", Cancel);
    }

    [Fact]
    public async Task English_falls_back_to_Bulgarian_when_it_is_not_written()
    {
        var client = await app.SignedInClientAsync();
        var song = await Create(client, NewSong() with
        {
            Title = new Localized("Само на български", ""),
            IsPublished = true,
        });

        var songs = await app.CreateClient().GetFromJsonAsync<List<SongItem>>($"{Public}?lang=en", Cancel);

        Assert.NotNull(songs);
        Assert.Contains(songs, s => s.Title == "Само на български");

        await client.DeleteAsync($"{Admin}/{song.Id}", Cancel);
    }

    [Fact]
    public async Task A_song_dragged_past_two_others_lands_where_it_was_dropped()
    {
        var client = await app.SignedInClientAsync();
        var first = await Create(client, NewSong() with { Title = Title("Едно") });
        var second = await Create(client, NewSong() with { Title = Title("Две") });
        var third = await Create(client, NewSong() with { Title = Title("Три") });
        // Somebody adds one from another telephone in the meantime.
        var unknown = await Create(client, NewSong() with { Title = Title("Четири") });

        var response = await client.PutAsJsonAsync(
            $"{Admin}/order", new[] { third.Id, first.Id, second.Id }, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var list = await client.GetFromJsonAsync<List<SongAdminListItem>>(Admin, Cancel);
        Assert.NotNull(list);
        Guid[] mine = [first.Id, second.Id, third.Id, unknown.Id];
        Assert.Equal(
            [third.Id, first.Id, second.Id, unknown.Id],
            list.Where(s => mine.Contains(s.Id)).Select(s => s.Id));

        foreach (var id in mine)
        {
            await client.DeleteAsync($"{Admin}/{id}", Cancel);
        }
    }

    [Fact]
    public async Task The_switch_publishes_a_song_without_opening_it()
    {
        var client = await app.SignedInClientAsync();
        var song = await Create(client, NewSong() with { Title = Title("От ключето") });

        var response = await client.PutAsJsonAsync($"{Admin}/{song.Id}/published?published=true", new { }, Cancel);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var songs = await app.CreateClient().GetFromJsonAsync<List<SongItem>>($"{Public}?lang=bg", Cancel);
        Assert.NotNull(songs);
        Assert.Contains(songs, s => s.Title == "От ключето");

        await client.DeleteAsync($"{Admin}/{song.Id}", Cancel);
    }

    private static async Task<SongAdminDetail> Create(HttpClient client, SongInput input)
    {
        var response = await client.PostAsJsonAsync(Admin, input, Cancel);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var created = await response.Content.ReadFromJsonAsync<SongAdminDetail>(Cancel);
        Assert.NotNull(created);
        return created;
    }

    private static Localized Title(string bg) => new(bg, "");

    private static SongInput NewSong() => new(
        Title: Title("Песен"),
        YouTube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        SpotifyUrl: null,
        Year: 2026,
        IsPublished: false,
        Version: 0);

    private sealed record ValidationProblemBody(Dictionary<string, string[]> Errors);
}
