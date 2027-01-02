using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Tests.Infrastructure;
using SkiaSharp;

namespace GeorgiPeev.Web.Tests.Concerts;

/// <summary>The picture that Facebook and Viber show beside a link to a concert.</summary>
[Collection(SharedApp.Name)]
public sealed class TicketPictureTests(TestApp app)
{
    private static readonly DateTimeOffset Evening = new(2030, 5, 9, 17, 0, 0, TimeSpan.Zero);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("Летен театър", "")]
    // Too long for one line, for two, and for any number of them.
    [InlineData("Национален дворец на културата, зала „Азарян“", "с духов оркестър и специални гости от цялата страна")]
    [InlineData("Многофункционалнаспортназалабезнитоедининтервалвиметосикойтотрябвадасесъкрати", "")]
    // Signs the typeface of the ticket does not have.
    [InlineData("Клуб 🎤 舞台", "★ премиера ★")]
    public async Task A_concert_has_a_ticket_in_the_shape_messengers_show(string venue, string note)
    {
        var slug = await CreateAsync(venue, note);

        var response = await app.CreateClient().GetAsync($"/concerts/{slug}/ticket.jpg", Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("image/jpeg", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("public, max-age=86400", response.Headers.CacheControl?.ToString());

        var file = await response.Content.ReadAsByteArrayAsync(Cancel);
        using var picture = SKBitmap.Decode(file);
        Assert.Equal((TicketPicture.Width, TicketPicture.Height), (picture.Width, picture.Height));
        // WhatsApp leaves out a picture above 300 kilobytes.
        Assert.InRange(file.Length, 20_000, 300_000);
    }

    [Fact]
    public async Task The_words_are_printed_and_in_the_language_asked_for()
    {
        var slug = await CreateAsync("Летен театър", "");
        var visitor = app.CreateClient();

        var bulgarian = await visitor.GetByteArrayAsync($"/concerts/{slug}/ticket.jpg", Cancel);
        var english = await visitor.GetByteArrayAsync($"/concerts/{slug}/ticket.jpg?lang=en", Cancel);

        Assert.NotEqual(bulgarian, english);

        // Where the numeral stands there is ink, and the bare paper has none that dark.
        using var picture = SKBitmap.Decode(bulgarian);
        Assert.True(DarkestIn(picture, new SKRectI(95, 180, 300, 330)) < 60);
    }

    [Fact]
    public async Task A_concert_that_is_not_on_the_site_has_no_ticket()
    {
        var hidden = await CreateAsync("Летен театър", "", isPublished: false);
        var visitor = app.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await visitor.GetAsync($"/concerts/{hidden}/ticket.jpg", Cancel)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await visitor.GetAsync("/concerts/no-such-concert/ticket.jpg", Cancel)).StatusCode);
    }

    [Fact]
    public void Whatever_is_printed_on_it_changes_its_address()
    {
        string[] addresses =
        [
            TicketPicture.VersionOf(Evening, "Летен театър", "Бургас", ""),
            TicketPicture.VersionOf(Evening.AddDays(1), "Летен театър", "Бургас", ""),
            TicketPicture.VersionOf(Evening, "Младежки дом", "Бургас", ""),
            TicketPicture.VersionOf(Evening, "Летен театър", "Варна", ""),
            TicketPicture.VersionOf(Evening, "Летен театър", "Бургас", "Соло"),
        ];

        Assert.Distinct(addresses);
        Assert.Equal(addresses[0], TicketPicture.VersionOf(Evening, "Летен театър", "Бургас", ""));
    }

    private static int DarkestIn(SKBitmap picture, SKRectI area)
    {
        var darkest = 255;
        for (var y = area.Top; y < area.Bottom; y++)
        {
            for (var x = area.Left; x < area.Right; x++)
            {
                darkest = Math.Min(darkest, picture.GetPixel(x, y).Green);
            }
        }

        return darkest;
    }

    private async Task<string> CreateAsync(string venue, string note, bool isPublished = true)
    {
        var admin = await app.SignedInClientAsync();
        var slug = $"ticket-{Guid.NewGuid():N}";
        var response = await admin.PostAsJsonAsync("/api/admin/concerts", new ConcertInput(
            slug, Evening, new Localized(venue, ""), new Localized("Бургас", ""),
            new Localized(note, ""), new Localized("", ""), null, isPublished, 0), Cancel);
        response.EnsureSuccessStatusCode();
        return slug;
    }
}
