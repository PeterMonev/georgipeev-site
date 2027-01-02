using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Songs;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Songs;

/// <summary>The pictures of the songs, with a YouTube that answers what it is told to.</summary>
[Collection(SharedApp.Name)]
public sealed class SongStillTests(TestApp app)
{
    private const string Admin = "/api/admin/songs";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_still_is_fetched_from_youtube_once_and_handed_out_from_here()
    {
        var youTube = new FakeYouTube();
        await using var server = ServerWith(youTube);
        await using var song = await PutSongAsync("stillOnce01");
        var client = server.CreateClient();

        var first = await client.GetAsync("/api/songs/stillOnce01/still.jpg", Cancel);
        var second = await client.GetAsync("/api/songs/stillOnce01/still.jpg", Cancel);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal("image/jpeg", first.Content.Headers.ContentType?.MediaType);
        Assert.Equal("public, max-age=604800", first.Headers.CacheControl?.ToString());
        Assert.Equal(FakeYouTube.Picture, await second.Content.ReadAsByteArrayAsync(Cancel));
        Assert.Equal(["/vi/stillOnce01/maxresdefault.jpg"], youTube.Asked);
    }

    [Fact]
    public async Task A_video_without_a_large_still_gives_the_one_it_has()
    {
        var youTube = new FakeYouTube { Large = false };
        await using var server = ServerWith(youTube);
        await using var song = await PutSongAsync("stillSmall1");

        var response = await server.CreateClient().GetAsync("/api/songs/stillSmall1/still.jpg", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("/vi/stillSmall1/hqdefault.jpg", youTube.Asked[^1]);
    }

    [Fact]
    public async Task Only_the_songs_of_this_site_have_stills_here()
    {
        var youTube = new FakeYouTube();
        await using var server = ServerWith(youTube);

        var response = await server.CreateClient().GetAsync("/api/songs/notOurSong1/still.jpg", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(youTube.Asked);
    }

    [Fact]
    public async Task A_youtube_that_cannot_be_reached_is_asked_again_the_next_time()
    {
        var youTube = new FakeYouTube { Reachable = false };
        await using var server = ServerWith(youTube);
        await using var song = await PutSongAsync("stillLater1");
        var client = server.CreateClient();

        var without = await client.GetAsync("/api/songs/stillLater1/still.jpg", Cancel);
        youTube.Reachable = true;
        var with = await client.GetAsync("/api/songs/stillLater1/still.jpg", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, without.StatusCode);
        Assert.Equal("no-store", without.Headers.CacheControl?.ToString());
        Assert.Equal(HttpStatusCode.OK, with.StatusCode);
    }

    private WebApplicationFactory<Program> ServerWith(FakeYouTube youTube) =>
        app.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddHttpClient<SongStills>().ConfigurePrimaryHttpMessageHandler(() => youTube)));

    private async Task<PutSong> PutSongAsync(string youTubeId)
    {
        var client = await app.SignedInClientAsync();
        var response = await client.PostAsJsonAsync(
            Admin,
            new SongInput(new Localized("Песен", ""), youTubeId, SpotifyUrl: null, Year: null, IsPublished: true, Version: 0),
            Cancel);
        response.EnsureSuccessStatusCode();
        var song = await response.Content.ReadFromJsonAsync<SongAdminDetail>(Cancel);
        return new PutSong(client, song!.Id);
    }

    /// <summary>Takes itself away: the tests share one database.</summary>
    private sealed class PutSong(HttpClient client, Guid id) : IAsyncDisposable
    {
        public async ValueTask DisposeAsync() => await client.DeleteAsync($"{Admin}/{id}", CancellationToken.None);
    }

    private sealed class FakeYouTube : HttpMessageHandler
    {
        public static readonly byte[] Picture = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];

        public bool Reachable { get; set; } = true;

        public bool Large { get; init; } = true;

        public List<string> Asked { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            if (!Reachable)
            {
                throw new HttpRequestException("No such host is known.");
            }

            var path = request.RequestUri!.AbsolutePath;
            Asked.Add(path);

            // For a size it does not have YouTube says 404 and sends a grey picture.
            var has = Large || !path.EndsWith("/maxresdefault.jpg", StringComparison.Ordinal);
            var response = new HttpResponseMessage(has ? HttpStatusCode.OK : HttpStatusCode.NotFound)
            {
                Content = new ByteArrayContent(Picture),
            };
            response.Content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
            return Task.FromResult(response);
        }
    }
}
