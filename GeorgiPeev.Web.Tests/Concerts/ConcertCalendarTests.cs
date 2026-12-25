using System.Net;
using System.Net.Http.Json;
using System.Text;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Concerts;

[Collection(SharedApp.Name)]
public sealed class ConcertCalendarTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_published_concert_comes_back_as_a_calendar_file()
    {
        var admin = await app.SignedInClientAsync();
        var slug = await Create(admin, "calendar-one", isPublished: true);

        var response = await app.CreateClient()
            .GetAsync($"/api/concerts/{slug}/calendar.ics?lang=bg", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/calendar", response.Content.Headers.ContentType?.MediaType);

        var ics = await response.Content.ReadAsStringAsync(Cancel);

        Assert.StartsWith("BEGIN:VCALENDAR", ics, StringComparison.Ordinal);
        Assert.EndsWith("END:VCALENDAR\r\n", ics, StringComparison.Ordinal);
        // Stable, so a calendar that already holds this concert updates it
        // instead of keeping two.
        Assert.Contains($"UID:{slug}@georgipeev", ics, StringComparison.Ordinal);
        // The start, in UTC, to the second — and an end two hours later.
        Assert.Contains("DTSTART:20270509T150000Z", ics, StringComparison.Ordinal);
        Assert.Contains("DTEND:20270509T170000Z", ics, StringComparison.Ordinal);
        Assert.Contains("LOCATION:", ics, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Every_line_fits_what_a_calendar_will_read()
    {
        var admin = await app.SignedInClientAsync();
        // Bulgarian, and long: every letter is two octets, so a line that
        // looks short is not.
        var slug = await Create(
            admin,
            "calendar-long",
            isPublished: true,
            note: string.Concat(Enumerable.Repeat("Солов концерт с оркестър ", 6)).Trim());

        var ics = await app.CreateClient()
            .GetStringAsync($"/api/concerts/{slug}/calendar.ics?lang=bg", Cancel);

        foreach (var line in ics.Split("\r\n"))
        {
            Assert.True(
                Encoding.UTF8.GetByteCount(line) <= 75,
                $"A line is {Encoding.UTF8.GetByteCount(line)} octets: {line}");
        }

        // Folded, not cut: the text survives being broken across lines.
        var unfolded = ics.Replace("\r\n ", "", StringComparison.Ordinal);
        Assert.Contains("Солов концерт с оркестър", unfolded, StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_unpublished_concert_has_no_calendar_file()
    {
        var admin = await app.SignedInClientAsync();
        var slug = await Create(admin, "calendar-hidden", isPublished: false);

        var response = await app.CreateClient()
            .GetAsync($"/api/concerts/{slug}/calendar.ics", Cancel);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private static async Task<string> Create(
        HttpClient admin, string slug, bool isPublished, string note = "Солов концерт")
    {
        var input = new ConcertInput(
            Slug: slug,
            // 18:00 in Sofia in May is 15:00 UTC — the file must say UTC.
            StartsAt: new DateTimeOffset(2027, 5, 9, 18, 0, 0, TimeSpan.FromHours(3)),
            Venue: new Localized("Летен театър", ""),
            City: new Localized("Бургас", ""),
            Note: new Localized(note, ""),
            Description: new Localized("", ""),
            TicketUrl: null,
            IsPublished: isPublished,
            Version: 0);

        var response = await admin.PostAsJsonAsync("/api/admin/concerts", input, Cancel);
        response.EnsureSuccessStatusCode();
        return slug;
    }
}
