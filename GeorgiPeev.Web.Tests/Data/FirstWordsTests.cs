using System.ComponentModel.DataAnnotations;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Data;

[Collection(SharedApp.Name)]
public sealed class FirstWordsTests(TestApp app) : IAsyncLifetime
{
    private static readonly DateTimeOffset Now = new(2027, 1, 2, 12, 0, 0, TimeSpan.Zero);

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => await EmptyAsync();

    public async ValueTask DisposeAsync() => await EmptyAsync();

    [Fact]
    public async Task An_empty_site_is_given_the_biography_and_the_songs()
    {
        await WriteAsync();

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var profile = await db.Profile.AsNoTracking().SingleAsync(Cancel);
        var songs = await db.Songs.AsNoTracking().OrderBy(s => s.SortOrder).ToListAsync(Cancel);

        Assert.StartsWith("Георги Пеев е", profile.Bio.Bg);
        Assert.StartsWith("Georgi Peev is", profile.Bio.En);
        Assert.Equal("Прах от моето сърце", songs[0].Title.Bg);
        Assert.All(songs, song => Assert.Equal(11, song.YouTubeId.Length));

        // What the admin would not let Georgi save must not be put there for him.
        var form = new AboutInput(
            profile.Bio, profile.SpotifyUrl, profile.AppleMusicUrl, profile.YouTubeUrl, profile.InstagramUrl, profile.FacebookUrl, 0);
        Validator.ValidateObject(form, new ValidationContext(form), validateAllProperties: true);
    }

    [Fact]
    public async Task What_Georgi_has_changed_or_deleted_stays_that_way()
    {
        await WriteAsync();

        await using (var scope = app.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var profile = await db.Profile.SingleAsync(Cancel);
            profile.Bio = profile.Bio with { Bg = "Пея." };
            await db.SaveChangesAsync(Cancel);
            await db.Songs.ExecuteDeleteAsync(Cancel);
        }

        await WriteAsync();

        await using var after = app.Services.CreateAsyncScope();
        var now = after.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal("Пея.", (await now.Profile.AsNoTracking().SingleAsync(Cancel)).Bio.Bg);
        Assert.False(await now.Songs.AnyAsync(Cancel));
    }

    private async Task WriteAsync()
    {
        await using var scope = app.Services.CreateAsyncScope();
        await FirstWords.WriteAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), Now, Cancel);
    }

    private async Task EmptyAsync()
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Songs.ExecuteDeleteAsync(Cancel);
        await db.Profile.ExecuteDeleteAsync(Cancel);
    }
}
