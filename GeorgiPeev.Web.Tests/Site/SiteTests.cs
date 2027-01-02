using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Photos;
using GeorgiPeev.Web.Features.Site;
using GeorgiPeev.Web.Tests.Infrastructure;
using SkiaSharp;

namespace GeorgiPeev.Web.Tests.Site;

/// <summary>
/// The texts and the placed photographs. Every test puts back what it has
/// changed: the others read the same pages.
/// </summary>
[Collection(SharedApp.Name)]
public sealed class SiteTests(TestApp app)
{
    private const string Words = "/api/admin/site/words";
    private const string Photos = "/api/admin/site/photos";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Only_who_has_signed_in_can_change_the_site()
    {
        var client = app.CreateClient();

        var words = await client.PutAsJsonAsync(Words, new Dictionary<string, Localized>(), Cancel);
        var photo = await client.PutAsJsonAsync($"{Photos}/home.wide", new PlaceInput(null), Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, words.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, photo.StatusCode);
    }

    [Fact]
    public async Task A_changed_text_arrives_with_the_page_and_in_its_title()
    {
        var admin = await app.SignedInClientAsync();
        await SaveAsync(admin, ("site.songs", new Localized("  Музика </script> ", "Music")));

        var html = await app.CreateClient().GetStringAsync("/songs", Cancel);
        var site = SiteIn(html);

        Assert.Contains("<title>Музика &lt;/script&gt; — Георги Пеев</title>", html);
        Assert.Equal(new Localized("Музика </script>", "Music"), site.Words["site.songs"]);

        await SaveAsync(admin, ("site.songs", null));
        Assert.Empty(SiteIn(await app.CreateClient().GetStringAsync("/songs", Cancel)).Words);
    }

    [Fact]
    public async Task The_first_text_written_by_hand_is_not_a_change()
    {
        var admin = await app.SignedInClientAsync();
        var first = SiteCatalog.Words["home.invite"];
        await SaveAsync(admin, ("home.invite", new Localized("Друго", "Other")));

        var site = await SaveAsync(admin, ("home.invite", new Localized(first.Bg, first.En)));

        Assert.DoesNotContain("home.invite", site.Words.Keys);
    }

    [Theory]
    [InlineData("site.concerts", "", "BgRequired")]
    [InlineData("no.such.text", "Нещо", "Invalid")]
    public async Task A_text_the_site_cannot_do_with_is_refused_and_nothing_is_saved(string key, string bg, string code)
    {
        var admin = await app.SignedInClientAsync();

        var response = await admin.PutAsJsonAsync(
            Words,
            new Dictionary<string, Localized> { [key] = new(bg, ""), ["home.hint"] = new("Няма да се запише", "") },
            Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(code, await response.Content.ReadAsStringAsync(Cancel), StringComparison.Ordinal);
        Assert.Empty((await ReadAsync()).Words);
    }

    [Fact]
    public async Task A_text_that_may_be_empty_is_kept_empty()
    {
        var admin = await app.SignedInClientAsync();

        var site = await SaveAsync(admin, ("home.hint", new Localized("", "")));

        Assert.Equal(new Localized("", ""), site.Words["home.hint"]);
        await SaveAsync(admin, ("home.hint", null));
    }

    [Fact]
    public async Task A_photograph_stands_where_it_was_put_until_it_is_deleted()
    {
        var admin = await app.SignedInClientAsync();
        var photo = await UploadAsync(admin);

        // Hidden from the gallery, and still good enough for its spot.
        await admin.PutAsJsonAsync($"/api/admin/photos/published?published=false", new[] { photo.Id }, Cancel);
        var placed = await admin.PutAsJsonAsync($"{Photos}/search.share", new PlaceInput(photo.Id), Cancel);

        Assert.Equal(HttpStatusCode.OK, placed.StatusCode);
        Assert.Equal(photo.Id, (await ReadAsync()).Photos["search.share"].Id);
        Assert.Contains($"{photo.Urls.Large}\" />", await app.CreateClient().GetStringAsync("/songs", Cancel), StringComparison.Ordinal);

        await admin.DeleteAsync($"/api/admin/photos/{photo.Id}", Cancel);
        Assert.Empty((await ReadAsync()).Photos);
    }

    [Fact]
    public async Task There_is_no_spot_and_no_photograph_that_is_not_there()
    {
        var admin = await app.SignedInClientAsync();

        var spot = await admin.PutAsJsonAsync($"{Photos}/no.such", new PlaceInput(null), Cancel);
        var photo = await admin.PutAsJsonAsync($"{Photos}/home.wide", new PlaceInput(Guid.NewGuid()), Cancel);

        Assert.Equal(HttpStatusCode.NotFound, spot.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, photo.StatusCode);
    }

    private async Task<SiteView> ReadAsync() =>
        (await app.CreateClient().GetFromJsonAsync<SiteView>("/api/site", Cancel))!;

    private static async Task<SiteView> SaveAsync(HttpClient admin, params (string Key, Localized? Text)[] texts)
    {
        var response = await admin.PutAsJsonAsync(Words, texts.ToDictionary(t => t.Key, t => t.Text), Cancel);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SiteView>(Cancel))!;
    }

    private static SiteView SiteIn(string html)
    {
        const string opens = "<script type=\"application/json\" id=\"site\">";
        var start = html.IndexOf(opens, StringComparison.Ordinal) + opens.Length;
        return JsonSerializer.Deserialize<SiteView>(
            html[start..html.IndexOf("</script>", start, StringComparison.Ordinal)], JsonSerializerOptions.Web)!;
    }

    private static async Task<PhotoAdminItem> UploadAsync(HttpClient admin)
    {
        using var bitmap = new SKBitmap(1200, 800);
        using var picture = SKImage.FromBitmap(bitmap);
        using var jpeg = picture.Encode(SKEncodedImageFormat.Jpeg, 80);
        using var form = new MultipartFormDataContent { { new ByteArrayContent(jpeg.ToArray()), "file", "stage.jpg" } };

        var response = await admin.PostAsync("/api/admin/photos", form, Cancel);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel))!;
    }
}
