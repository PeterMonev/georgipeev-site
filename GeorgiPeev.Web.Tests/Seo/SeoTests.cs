using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.Seo;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Seo;

[Collection(SharedApp.Name)]
public sealed class SeoTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public void Values_are_encoded_before_they_reach_the_html()
    {
        var meta = new PageMeta("Зала \"Х\" <script>", "A & B", "https://cdn/x.webp");

        var html = SeoHtml.Render(TestApp.IndexHtml, meta, "https://example.test/concerts/x");

        Assert.Contains("<title>Зала &quot;Х&quot; &lt;script&gt;</title>", html);
        Assert.Contains("<meta property=\"og:description\" content=\"A &amp; B\" />", html);
        Assert.Contains("<link rel=\"canonical\" href=\"https://example.test/concerts/x\" />", html);
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("noindex", html);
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
    public async Task An_unknown_api_route_is_not_a_page()
    {
        var response = await app.CreateClient().GetAsync("/api/no-such-thing", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal(0, response.Content.Headers.ContentLength);
    }
}
