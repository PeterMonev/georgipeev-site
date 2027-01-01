using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.News;
using GeorgiPeev.Web.Features.Seo;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Seo;

[Collection(SharedApp.Name)]
public sealed class SeoTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public void Values_are_encoded_before_they_reach_the_html()
    {
        var meta = new PageMeta("Зала \"Х\" <script>", "A & B", new SharedPicture("https://cdn/x.webp", 1600, 900));

        var html = SeoHtml.Render(TestApp.IndexHtml, meta, "https://example.test/concerts/x");

        Assert.Contains("<title>Зала &quot;Х&quot; &lt;script&gt;</title>", html);
        Assert.Contains("<meta property=\"og:description\" content=\"A &amp; B\" />", html);
        Assert.Contains("<link rel=\"canonical\" href=\"https://example.test/concerts/x\" />", html);
        Assert.Contains("<meta property=\"og:image:width\" content=\"1600\" />", html);
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("noindex", html);
    }

    [Fact]
    public void A_title_with_a_dollar_sign_is_only_a_title()
    {
        var html = SeoHtml.Render(TestApp.IndexHtml, new PageMeta("Вход $0 и $1", "", null), "https://example.test/");

        Assert.Contains("<title>Вход $0 и $1</title>", html);
    }

    [Theory]
    [InlineData("/concerts/", "https://localhost/concerts")]
    [InlineData("/concerts", "https://localhost/concerts")]
    [InlineData("/", "https://localhost/")]
    public async Task A_page_has_one_address_however_it_was_asked_for(string asked, string canonical)
    {
        var html = await app.CreateClient().GetStringAsync(asked, Cancel);

        Assert.Contains($"<link rel=\"canonical\" href=\"{canonical}\" />", html);
        Assert.Contains($"<meta property=\"og:url\" content=\"{canonical}\" />", html);
    }

    [Fact]
    public async Task A_story_is_not_told_to_crawlers_before_its_day()
    {
        var admin = await app.SignedInClientAsync();
        var slug = $"later-{Guid.NewGuid():N}";
        var created = await admin.PostAsJsonAsync("/api/admin/news", new NewsInput(
            slug, DateTimeOffset.UtcNow.AddDays(3),
            new Localized("Нов албум", ""), new Localized("Излиза след три дни", ""),
            new Localized("", ""), null, true, 0), Cancel);
        created.EnsureSuccessStatusCode();

        var response = await app.CreateClient().GetAsync($"/news/{slug}", Cancel);
        var html = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("Нов албум", html);
    }

    [Fact]
    public async Task A_concert_page_carries_its_own_title_and_description()
    {
        var admin = await app.SignedInClientAsync();
        var slug = $"seo-{Guid.NewGuid():N}";
        var created = await admin.PostAsJsonAsync("/api/admin/concerts", new ConcertInput(
            slug, new DateTimeOffset(2030, 5, 9, 17, 0, 0, TimeSpan.Zero),
            new Localized("Летен театър", ""), new Localized("Бургас", ""),
            new Localized("Соло", ""), new Localized("", ""), null, true, 0), Cancel);
        created.EnsureSuccessStatusCode();

        // A crawler: no cookie, no JavaScript, just the address.
        var response = await app.CreateClient().GetAsync($"/concerts/{slug}", Cancel);
        var html = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.StartsWith("text/html", response.Content.Headers.ContentType?.ToString());
        Assert.Contains("<title>Летен театър, Бургас — Георги Пеев</title>", html);
        // 17:00 UTC on a May evening is 20:00 in Sofia.
        Assert.Contains("content=\"9 май 2030, 20:00 — Бургас. Соло\"", html);
        Assert.Contains($"<meta property=\"og:url\" content=\"https://localhost/concerts/{slug}\" />", html);
        // The React app still gets its root to render into.
        Assert.Contains("<div id=\"root\"></div>", html);
    }

    [Fact]
    public async Task A_concert_is_described_to_search_engines_as_an_event()
    {
        var admin = await app.SignedInClientAsync();
        var slug = $"event-{Guid.NewGuid():N}";
        var created = await admin.PostAsJsonAsync("/api/admin/concerts", new ConcertInput(
            slug, new DateTimeOffset(2030, 5, 9, 17, 0, 0, TimeSpan.Zero),
            new Localized("Зала </script><b>", ""), new Localized("Бургас", ""),
            new Localized("", ""), new Localized("", ""), "https://tickets.example/1", true, 0), Cancel);
        created.EnsureSuccessStatusCode();

        var html = await app.CreateClient().GetStringAsync($"/concerts/{slug}", Cancel);
        var facts = FactsIn(html);

        // The whole value came back, so the venue did not end the script early.
        Assert.Equal("Зала </script><b>", facts["location"]!["name"]!.GetValue<string>());
        Assert.Equal("MusicEvent", facts["@type"]!.GetValue<string>());
        // The hour in Sofia, with the offset it has in May.
        Assert.Equal("2030-05-09T20:00:00+03:00", facts["startDate"]!.GetValue<string>());
        Assert.Equal("https://tickets.example/1", facts["offers"]!["url"]!.GetValue<string>());
        Assert.Equal($"https://localhost/concerts/{slug}", facts["url"]!.GetValue<string>());
        Assert.StartsWith($"https://localhost/concerts/{slug}/ticket.jpg?v=", facts["image"]!.GetValue<string>(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_home_page_says_who_he_is_and_fetches_its_first_picture()
    {
        var html = await app.CreateClient().GetStringAsync("/", Cancel);

        Assert.Equal("Person", FactsIn(html)["@type"]!.GetValue<string>());
        Assert.Contains("rel=\"preload\" as=\"image\" fetchpriority=\"high\" href=\"/art/film/1/wide/ride-000.webp\"", html);

        // A page without the film must not pay for it.
        var other = await app.CreateClient().GetStringAsync("/songs", Cancel);
        Assert.DoesNotContain("/art/film/", other);
    }

    private static JsonNode FactsIn(string html)
    {
        const string opens = "<script type=\"application/ld+json\">";
        var start = html.IndexOf(opens, StringComparison.Ordinal) + opens.Length;
        return JsonNode.Parse(html[start..html.IndexOf("</script>", start, StringComparison.Ordinal)])!;
    }

    [Fact]
    public async Task An_unknown_page_is_a_real_404_that_crawlers_must_forget()
    {
        var response = await app.CreateClient().GetAsync("/concerts/no-such-concert", Cancel);
        var html = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("<meta name=\"robots\" content=\"noindex\" />", html);
        Assert.Contains("<div id=\"root\"></div>", html);
    }

    [Fact]
    public async Task The_admin_is_kept_out_of_search_results()
    {
        var response = await app.CreateClient().GetAsync("/admin/concerts", Cancel);
        var html = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("noindex", html);
        Assert.DoesNotContain("canonical", html);
    }

    [Fact]
    public async Task A_file_with_a_hash_in_its_name_is_kept_and_the_page_is_not()
    {
        var root = app.Services.GetRequiredService<IWebHostEnvironment>().WebRootPath;
        Directory.CreateDirectory(Path.Combine(root, "assets"));
        await File.WriteAllTextAsync(Path.Combine(root, "assets", "index-abc123.css"), "body{}", Cancel);
        await File.WriteAllTextAsync(Path.Combine(root, "favicon.svg"), "<svg/>", Cancel);
        var client = app.CreateClient();

        var asset = await client.GetAsync("/assets/index-abc123.css", Cancel);
        Assert.Equal(HttpStatusCode.OK, asset.StatusCode);
        Assert.Equal("public, max-age=31536000, immutable", asset.Headers.CacheControl?.ToString());

        // The page names the files, so an old copy of it would ask for old ones.
        var page = await client.GetAsync("/", Cancel);
        Assert.True(page.Headers.CacheControl?.NoCache);

        // No hash in the name, so nothing says when it has changed.
        var icon = await client.GetAsync("/favicon.svg", Cancel);
        Assert.Equal(HttpStatusCode.OK, icon.StatusCode);
        Assert.Null(icon.Headers.CacheControl);
    }

    [Fact]
    public async Task An_unknown_api_route_is_not_a_page()
    {
        var response = await app.CreateClient().GetAsync("/api/no-such-thing", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal(0, response.Content.Headers.ContentLength);
    }
}
