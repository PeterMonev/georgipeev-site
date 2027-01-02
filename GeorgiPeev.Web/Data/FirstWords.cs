using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Features.Songs;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Data;

/// <summary>
/// What the site says about Georgi before he has written anything in it: the
/// biography, his channel and his songs.
///
/// It lives here and not only in a database, because a database can be thrown
/// away and begun again, and has been. The moment there is a profile this does
/// nothing any more: from then on the words are his, edited in the admin, and
/// a song he has deleted does not come back at the next start.
/// </summary>
internal static class FirstWords
{
    private const string Channel = "https://www.youtube.com/@georgipeevofficial";

    /// <summary>
    /// In the order they are shown. A year is given only where the video itself
    /// came out with the song; the others were uploaded long after it.
    /// </summary>
    private static readonly (string Bg, string En, string YouTubeId, int? Year)[] Songs =
    [
        ("Прах от моето сърце", "Prah ot moeto sartse", "Pyuu1DZek6A", 2026),
        ("Веднъж в живота", "Vednazh v zhivota", "Py_HUik_WZc", 2025),
        ("Малкият принц", "Malkiyat Prints", "AaIcY6D8hCQ", null),
        ("Коледен огън, с Емилия Валенти", "Koleden Ogan, with Emilia Valenti", "xkk-4-toCxE", 2024),
        ("Коледна молитва, с Емилия Валенти", "Koledna Molitva, with Emilia Valenti", "AiyekzyPquo", null),
        ("Дядо Коледа, защо?", "Dyado Koleda, Zashto?", "d2lvCCt0swI", 2024),
        ("Second Life, с Rock Up", "Second Life, with Rock Up", "Ow2NxdEtC9U", 2015),
        ("Сила, с Rock Up", "Sila, with Rock Up", "Ht1P_SR7cUI", null),
    ];

    public static async Task EnsureWrittenAsync(IServiceProvider services, IConfiguration configuration)
    {
        if (!configuration.GetValue("FirstWords", defaultValue: true))
        {
            return;
        }

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = scope.ServiceProvider.GetRequiredService<TimeProvider>().GetUtcNow();
        await WriteAsync(db, now);
    }

    /// <summary>Writes them, unless somebody already has.</summary>
    public static async Task WriteAsync(AppDbContext db, DateTimeOffset now, CancellationToken cancellationToken = default)
    {
        if (await db.Profile.AnyAsync(cancellationToken))
        {
            return;
        }

        db.Profile.Add(new SiteProfile
        {
            Bio = new Localized(Read("bio.bg.txt"), Read("bio.en.txt")),
            YouTubeUrl = Channel,
            UpdatedUtc = now,
        });

        if (!await db.Songs.AnyAsync(cancellationToken))
        {
            db.Songs.AddRange(Songs.Select((song, index) => new Song
            {
                Title = new Localized(song.Bg, song.En),
                YouTubeId = song.YouTubeId,
                Year = song.Year,
                SortOrder = index,
                IsPublished = true,
                CreatedUtc = now,
            }));
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// The text, with the line ends the admin's own field uses, so that opening
    /// and saving it there is not already a change.
    /// </summary>
    private static string Read(string name)
    {
        using var stream = typeof(FirstWords).Assembly.GetManifestResourceStream($"first-words/{name}")
            ?? throw new InvalidOperationException($"{name} was not built into the server.");
        using var reader = new StreamReader(stream);

        return reader.ReadToEnd().ReplaceLineEndings("\n").Trim();
    }
}
