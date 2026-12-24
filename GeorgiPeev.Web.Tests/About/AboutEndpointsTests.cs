using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.About;

[Collection(SharedApp.Name)]
public sealed class AboutEndpointsTests(TestApp app)
{
    private const string Admin = "/api/admin/about";
    private const string Public = "/api/about";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Anonymous_requests_to_the_admin_are_rejected()
    {
        var client = app.CreateClient();

        var response = await client.GetAsync(Admin, Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task What_is_saved_is_what_the_public_page_reads()
    {
        var client = await app.SignedInClientAsync();

        var saved = await Save(client, NewProfile());

        var view = await client.GetFromJsonAsync<AboutView>($"{Public}?lang=bg", Cancel);
        Assert.NotNull(view);
        Assert.Equal(saved.Bio.Bg, view.Bio);

        // Only the services with an address, in the order the site shows them.
        Assert.Equal(
            ["spotify", "youTube"],
            view.Links.Select(l => l.Kind));
        Assert.Equal("https://open.spotify.com/artist/georgi", view.Links[0].Url);
    }

    [Fact]
    public async Task English_falls_back_to_Bulgarian_when_it_is_not_written()
    {
        var client = await app.SignedInClientAsync();
        await Save(client, NewProfile() with { Bio = new Localized("Само на български.", "") });

        var view = await client.GetFromJsonAsync<AboutView>($"{Public}?lang=en", Cancel);

        Assert.NotNull(view);
        Assert.Equal("Само на български.", view.Bio);
    }

    [Fact]
    public async Task An_address_that_is_not_a_url_is_refused_by_its_own_field()
    {
        var client = await app.SignedInClientAsync();
        var input = NewProfile() with { SpotifyUrl = "open.spotify.com/artist/georgi" };

        var response = await client.PutAsJsonAsync(Admin, input, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemBody>(Cancel);
        Assert.NotNull(problem);
        Assert.Equal(["InvalidUrl"], problem.Errors["SpotifyUrl"]);
    }

    [Fact]
    public async Task A_save_against_an_old_version_is_a_conflict()
    {
        var client = await app.SignedInClientAsync();
        var first = await Save(client, NewProfile());

        // Someone else saves in between, which moves the row version on.
        await Save(client, NewProfile() with { Version = first.Version });

        var response = await client.PutAsJsonAsync(
            Admin, NewProfile() with { Version = first.Version }, Cancel);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public async Task A_cleared_address_is_stored_as_nothing_at_all(string? cleared)
    {
        var client = await app.SignedInClientAsync();
        var saved = await Save(client, NewProfile());

        var after = await Save(
            client,
            NewProfile() with { SpotifyUrl = cleared, Version = saved.Version });

        // Emptying a box is not a mistake to be reported back as "InvalidUrl",
        // whichever of the three shapes of "nothing" the client happens to send.
        Assert.Null(after.SpotifyUrl);
    }

    /// <summary>
    /// Saves, reading the current row version first. There is one profile and
    /// the tests share it, so each save has to start from where the last one
    /// left off rather than from a version of its own.
    /// </summary>
    private static async Task<AboutAdminDetail> Save(HttpClient client, AboutInput input)
    {
        var current = await client.GetFromJsonAsync<AboutAdminDetail>(Admin, Cancel);
        Assert.NotNull(current);

        var response = await client.PutAsJsonAsync(
            Admin, input with { Version = current.Version }, Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = await response.Content.ReadFromJsonAsync<AboutAdminDetail>(Cancel);
        Assert.NotNull(saved);
        return saved;
    }

    private static AboutInput NewProfile() => new(
        new Localized("Пее от дете.\n\nВтори абзац.", "Singing since childhood."),
        SpotifyUrl: "https://open.spotify.com/artist/georgi",
        AppleMusicUrl: null,
        YouTubeUrl: "https://www.youtube.com/@georgipeev",
        InstagramUrl: null,
        FacebookUrl: null,
        Version: 0);

    private sealed record ValidationProblemBody(Dictionary<string, string[]> Errors);
}
