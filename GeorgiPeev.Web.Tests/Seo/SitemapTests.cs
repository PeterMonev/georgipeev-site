using System.Net;
using System.Net.Http.Json;
using System.Xml.Linq;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Seo;

[Collection(SharedApp.Name)]
public sealed class SitemapTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task The_sitemap_lists_the_pages_that_always_exist()
    {
        var client = app.CreateClient();

        var response = await client.GetAsync("/sitemap.xml", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/xml", response.Content.Headers.ContentType?.MediaType);

        var locations = await LocationsAsync(response);
        Assert.Contains("https://localhost/", locations);
        Assert.Contains("https://localhost/concerts", locations);
        Assert.Contains("https://localhost/about", locations);
        Assert.Contains("https://localhost/contact", locations);

        // The admin is nobody's business and has no place in a sitemap.
        Assert.DoesNotContain(locations, l => l.Contains("/admin", StringComparison.Ordinal));
    }

    [Fact]
    public async Task Every_address_in_the_sitemap_is_a_page_and_no_two_sections_share_a_title()
    {
        var client = app.CreateClient();
        var titles = new List<string>();

        foreach (var location in await LocationsAsync(await client.GetAsync("/sitemap.xml", Cancel)))
        {
            // The list of pages and the titles of the pages live in two files.
            // An address in only one of them is sent to crawlers as a 404.
            var response = await client.GetAsync(location, Cancel);
            Assert.True(response.IsSuccessStatusCode, $"{location} answered {response.StatusCode}");

            // Two evenings in the same hall may well be called the same, and in
            // these tests they are. The sections of the site may not.
            if (new Uri(location).Segments.Length <= 2)
            {
                var html = await response.Content.ReadAsStringAsync(Cancel);
                titles.Add(html.Split("<title>")[1].Split("</title>")[0]);
            }
        }

        Assert.NotEmpty(titles);
        Assert.Equal(titles.Count, titles.Distinct().Count());
    }

    [Fact]
    public async Task A_published_concert_is_listed_and_an_unpublished_one_is_not()
    {
        var admin = await app.SignedInClientAsync();
        var shown = await CreateConcert(admin, "sitemap-published", isPublished: true);
        var hidden = await CreateConcert(admin, "sitemap-hidden", isPublished: false);

        var locations = await LocationsAsync(await app.CreateClient().GetAsync("/sitemap.xml", Cancel));

        Assert.Contains($"https://localhost/concerts/{shown}", locations);
        Assert.DoesNotContain($"https://localhost/concerts/{hidden}", locations);
    }

    [Fact]
    public async Task Robots_keeps_crawlers_out_of_the_admin_and_points_at_the_sitemap()
    {
        var client = app.CreateClient();

        var response = await client.GetAsync("/robots.txt", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/plain", response.Content.Headers.ContentType?.MediaType);

        var body = await response.Content.ReadAsStringAsync(Cancel);
        Assert.Contains("Disallow: /admin", body, StringComparison.Ordinal);
        Assert.Contains("Disallow: /api/", body, StringComparison.Ordinal);
        // An absolute address: a relative one is not allowed here.
        Assert.Contains("Sitemap: https://localhost/sitemap.xml", body, StringComparison.Ordinal);
    }

    private static async Task<List<string>> LocationsAsync(HttpResponseMessage response)
    {
        var xml = XDocument.Parse(await response.Content.ReadAsStringAsync(Cancel));
        XNamespace ns = "http://www.sitemaps.org/schemas/sitemap/0.9";

        return xml.Root!.Elements(ns + "url")
            .Select(url => url.Element(ns + "loc")!.Value)
            .ToList();
    }

    private static async Task<string> CreateConcert(HttpClient admin, string slug, bool isPublished)
    {
        var input = new ConcertInput(
            Slug: slug,
            StartsAt: DateTimeOffset.UtcNow.AddDays(40),
            Venue: new Localized("Зала", ""),
            City: new Localized("София", ""),
            Note: new Localized("", ""),
            Description: new Localized("", ""),
            TicketUrl: null,
            IsPublished: isPublished,
            Version: 0);

        var response = await admin.PostAsJsonAsync("/api/admin/concerts", input, Cancel);
        response.EnsureSuccessStatusCode();
        return slug;
    }
}
