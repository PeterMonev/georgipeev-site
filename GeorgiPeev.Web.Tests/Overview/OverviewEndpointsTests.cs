using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.Enquiries;
using GeorgiPeev.Web.Features.Overview;
using GeorgiPeev.Web.Features.Songs;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Overview;

/// <summary>
/// The database is shared with every other test, so nothing here expects a
/// number of its own: each test looks, changes one thing, and looks again.
/// </summary>
[Collection(SharedApp.Name)]
public sealed class OverviewEndpointsTests(TestApp app)
{
    private const string Url = "/api/admin/overview";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Anonymous_requests_are_rejected()
    {
        var response = await app.CreateClient().GetAsync(Url, Cancel);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task The_next_concert_is_the_soonest_one_visitors_can_see()
    {
        var client = await app.SignedInClientAsync();
        var before = await Read(client);

        // Sooner than anything else, and a draft: it must not be called next.
        var draft = await CreateConcert(client, NewConcert(hours: 1) with { IsPublished = false });
        var soon = await CreateConcert(client, NewConcert(hours: 2) with { City = new Localized("Варна", "") });
        var over = await CreateConcert(client, NewConcert(hours: -2) with { City = new Localized("Русе", "") });

        var after = await Read(client);

        Assert.NotNull(after.NextConcert);
        Assert.Equal(soon.Id, after.NextConcert.Id);
        Assert.Equal("Варна", after.NextConcert.City);
        Assert.Equal(before.UpcomingConcerts + 1, after.UpcomingConcerts);
        Assert.Equal(before.Concerts.Published + 2, after.Concerts.Published);
        Assert.Equal(before.Concerts.Drafts + 1, after.Concerts.Drafts);
        // Both published ones lack their English. Only the one still ahead is
        // worth asking about.
        Assert.Equal(before.Concerts.Unfinished + 1, after.Concerts.Unfinished);

        foreach (var id in new[] { draft.Id, soon.Id, over.Id })
        {
            await client.DeleteAsync($"/api/admin/concerts/{id}", Cancel);
        }
    }

    [Fact]
    public async Task What_visitors_do_not_see_is_a_draft_and_not_unfinished()
    {
        var client = await app.SignedInClientAsync();
        var before = await Read(client);

        var response = await client.PostAsJsonAsync("/api/admin/songs", new SongInput(
            new Localized("Само на български", ""), "dQw4w9WgXcQ", null, null, IsPublished: false, Version: 0), Cancel);
        var song = await response.Content.ReadFromJsonAsync<SongAdminDetail>(Cancel);
        Assert.NotNull(song);

        var hidden = await Read(client);
        Assert.Equal(before.Songs with { Drafts = before.Songs.Drafts + 1 }, hidden.Songs);

        await client.PutAsJsonAsync($"/api/admin/songs/{song.Id}/published?published=true", new { }, Cancel);
        var shown = await Read(client);
        Assert.Equal(before.Songs.Published + 1, shown.Songs.Published);
        Assert.Equal(before.Songs.Unfinished + 1, shown.Songs.Unfinished);

        await client.DeleteAsync($"/api/admin/songs/{song.Id}", Cancel);
    }

    [Fact]
    public async Task The_newest_unread_enquiry_is_the_one_shown()
    {
        var client = await app.SignedInClientAsync();
        var before = await Read(client);

        await app.CreateClient().PostAsJsonAsync("/api/enquiries", new EnquiryInput(
            "Най-новото", "new@example.bg", null, null, "Дълго чакано запитване за лятото.", null), Cancel);

        var after = await Read(client);

        Assert.Equal(before.UnreadEnquiries + 1, after.UnreadEnquiries);
        Assert.NotNull(after.NewestEnquiry);
        Assert.Equal("Най-новото", after.NewestEnquiry.Name);

        await client.DeleteAsync($"/api/admin/enquiries/{after.NewestEnquiry.Id}", Cancel);
    }

    [Fact]
    public async Task The_profile_is_measured_by_what_was_saved()
    {
        var client = await app.SignedInClientAsync();
        var profile = await client.GetFromJsonAsync<AboutAdminDetail>("/api/admin/about", Cancel);
        Assert.NotNull(profile);

        var saved = await client.PutAsJsonAsync("/api/admin/about", new AboutInput(
            new Localized("Пее от малък.", ""),
            SpotifyUrl: "https://open.spotify.com/artist/georgi",
            AppleMusicUrl: null,
            YouTubeUrl: null,
            InstagramUrl: "https://www.instagram.com/georgi",
            FacebookUrl: null,
            profile.Version), Cancel);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        var overview = await Read(client);

        Assert.Equal(new ProfileProgress(HasBio: true, HasEnglishBio: false, Links: 2), overview.Profile);
    }

    private static async Task<AdminOverview> Read(HttpClient client)
    {
        var overview = await client.GetFromJsonAsync<AdminOverview>(Url, Cancel);
        Assert.NotNull(overview);
        return overview;
    }

    private static ConcertInput NewConcert(int hours) => new(
        Slug: $"overview-{Guid.NewGuid():N}",
        StartsAt: DateTimeOffset.UtcNow.AddHours(hours),
        Venue: new Localized("Зала 1", "Hall 1"),
        City: new Localized("София", "Sofia"),
        Note: new Localized("", ""),
        Description: new Localized("", ""),
        TicketUrl: null,
        IsPublished: true,
        Version: 0);

    private static async Task<ConcertAdminDetail> CreateConcert(HttpClient client, ConcertInput input)
    {
        var response = await client.PostAsJsonAsync("/api/admin/concerts", input, Cancel);
        response.EnsureSuccessStatusCode();

        var created = await response.Content.ReadFromJsonAsync<ConcertAdminDetail>(Cancel);
        Assert.NotNull(created);
        return created;
    }
}
