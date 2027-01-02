using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Caching.Memory;
using SkiaSharp;

namespace GeorgiPeev.Web.Features.Concerts;

/// <summary>
/// The ticket as a picture, for when somebody sends a concert to a friend.
///
/// Facebook and Viber show one picture beside a link, and it is most of what
/// anybody sees of it. So that picture is the ticket itself, with the day and
/// the hall on it: what the message is about can be read without opening it.
///
/// The paper is a finished picture from art/marks.mjs. Only the words are
/// printed here, because only they differ from one concert to the next.
/// </summary>
internal sealed class TicketPicture : IDisposable
{
    /// <summary>The shape every messenger and social network crops to.</summary>
    public const int Width = 1200;
    public const int Height = 630;

    /// <summary>Changed by hand when the drawing changes, so that nobody keeps showing the old one.</summary>
    private const string Edition = "1";

    // The card is measured in its own centimetres, as in Ticket.module.css and
    // art/ticket.py: 15.8 to the perforation, 7.2 after it, 9.6 tall.
    private const float Cm = 48;
    private const float Left = (Width - (23 * Cm)) / 2;
    private const float Top = (Height - (9.6f * Cm)) / 2;
    private const float Edge = 0.94f * Cm;
    private const float InnerWidth = (15.8f * Cm) - (2 * Edge);

    private static readonly TimeZoneInfo Sofia = TimeZoneInfo.FindSystemTimeZoneById("Europe/Sofia");

    private readonly SKImage _paper = SKImage.FromEncodedData(Resource("paper.jpg"));
    private readonly SKTypeface _display = SKTypeface.FromData(Resource("Prata-Regular.ttf"));
    private readonly SKTypeface _text = SKTypeface.FromData(Resource("GolosText.ttf"));

    /// <summary>
    /// The last few that were asked for. A link sent to a group is opened by
    /// every phone in it at once, and the free server has a tenth of a processor.
    /// </summary>
    private readonly MemoryCache _drawn = new(new MemoryCacheOptions { SizeLimit = 24 });
    private readonly Lock _press = new();

    /// <summary>
    /// A short name for exactly this print. It goes into the address, because
    /// Facebook keeps a picture for weeks: a concert that has moved needs an
    /// address nobody has seen before.
    /// </summary>
    public static string VersionOf(DateTimeOffset startsAt, string venue, string city, string note)
    {
        var print = string.Join('\n', Edition, startsAt.UtcTicks.ToString(CultureInfo.InvariantCulture), venue, city, note);
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(print)))[..12];
    }

    public byte[] For(ConcertDetail concert, bool english, string singer)
    {
        var key = (VersionOf(concert.StartsAt, concert.Venue, concert.City, concert.Note), english, singer);
        if (_drawn.TryGetValue(key, out byte[]? ready) && ready is not null)
        {
            return ready;
        }

        // One at a time: whoever comes second finds the first one's work.
        lock (_press)
        {
            return _drawn.GetOrCreate(key, entry =>
            {
                entry.Size = 1;
                entry.SlidingExpiration = TimeSpan.FromHours(6);
                return Draw(concert, english, singer);
            })!;
        }
    }

    private byte[] Draw(ConcertDetail concert, bool english, string singer)
    {
        using var surface = SKSurface.Create(new SKImageInfo(Width, Height));
        var canvas = surface.Canvas;
        canvas.DrawImage(_paper, 0, 0, SKSamplingOptions.Default);

        // Ink sinks into paper: multiplied, so the grain and the light of the
        // card go on through the letters.
        using var ink = new SKPaint { Color = new SKColor(0x2b, 0x11, 0x24), BlendMode = SKBlendMode.Multiply, IsAntialias = true };

        var culture = CultureInfo.GetCultureInfo(english ? "en-GB" : "bg-BG");
        var starts = TimeZoneInfo.ConvertTime(concert.StartsAt, Sofia);
        var x = Left + Edge;
        var right = x + InnerWidth;

        // Across the top: whose ticket it is.
        var top = Top + Edge + (0.6f * Cm);
        Print(canvas, ink, singer, _display, 0.84f, x, top);
        Print(canvas, ink, english ? "CONCERT" : "КОНЦЕРТ", _text, 0.4f, right, top, tracking: 0.14f, from: 1);

        // The numeral first and everything else in its shadow. Prata's figures
        // stand 0.77 of their size tall, which is what places the lines beside.
        const float Numeral = 3.7f;
        var foot = Top + (5 * Cm);
        var head = foot - (Numeral * 0.77f * Cm);
        var after = Print(canvas, ink, starts.ToString("%d", culture), _display, Numeral, x - (0.045f * Numeral * Cm), foot, tracking: -0.05f);
        var beside = after + (0.62f * Cm);
        Print(canvas, ink, starts.ToString("MMMM", culture), _display, 1.35f, beside, head + (0.98f * Cm));
        Print(canvas, ink, starts.ToString("yyyy", culture), _display, 0.84f, beside, head + (1.96f * Cm));
        Print(canvas, ink, starts.ToString("dddd", culture), _text, 0.52f, beside, foot);

        // Up from the bottom edge: the town, and over it the hall, in letters as
        // large as its name allows.
        var bottom = Top + (9.6f * Cm) - Edge;
        var town = concert.Note == "" ? concert.City : $"{concert.City} · {concert.Note}";
        Print(canvas, ink, Shortened(town, _text, 0.54f), _text, 0.54f, x, bottom - (0.08f * Cm), tracking: 0);

        var (size, lines) = Fitted(concert.Venue);
        for (var i = 0; i < lines.Count; i++)
        {
            var up = (lines.Count - 1 - i) * 1.06f * size;
            Print(canvas, ink, lines[i], _display, size, x, bottom - ((0.96f + up) * Cm));
        }

        // The hour, in the middle of the record pressed into the stub.
        var middle = Left + ((15.8f + 3.6f) * Cm);
        Print(canvas, ink, starts.ToString("HH:mm", CultureInfo.InvariantCulture), _display, 1.16f, middle, Top + (5.06f * Cm), from: 0.5f);
        Print(canvas, ink, english ? "start" : "начало", _text, 0.4f, middle, Top + (5.72f * Cm), tracking: 0.02f, from: 0.5f);

        using var picture = surface.Snapshot();
        using var file = picture.Encode(SKEncodedImageFormat.Jpeg, 88);
        return file.ToArray();
    }

    /// <summary>
    /// The largest letters in which the name of a hall fits: on one line if it
    /// is short, on two if it is the National Palace of something.
    /// </summary>
    private (float Size, IReadOnlyList<string> Lines) Fitted(string venue)
    {
        foreach (var size in (ReadOnlySpan<float>)[1.75f, 1.5f, 1.3f])
        {
            if (WidthOf(venue, _display, size) <= InnerWidth)
            {
                return (size, [venue]);
            }
        }

        var words = venue.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        foreach (var size in (ReadOnlySpan<float>)[1.12f, 0.96f, 0.8f])
        {
            // The break that leaves the two lines most alike.
            var best = Enumerable.Range(1, Math.Max(0, words.Length - 1))
                .Select(at => (string[])[string.Join(' ', words[..at]), string.Join(' ', words[at..])])
                .MinBy(pair => pair.Max(line => WidthOf(line, _display, size)));

            if (best is not null && best.All(line => WidthOf(line, _display, size) <= InnerWidth))
            {
                return (size, best);
            }
        }

        return (0.8f, [Shortened(venue, _display, 0.8f)]);
    }

    private string Shortened(string text, SKTypeface face, float size)
    {
        if (WidthOf(text, face, size) <= InnerWidth)
        {
            return text;
        }

        var length = text.Length;
        while (length > 1 && WidthOf($"{text[..length]}…", face, size) > InnerWidth)
        {
            length--;
        }

        return $"{text[..length].TrimEnd()}…";
    }

    /// <summary>Letters drawn by the display face sit a little closer, as they do on the page.</summary>
    private float Tracking(SKTypeface face) => face == _display ? -0.02f : 0;

    private float WidthOf(string text, SKTypeface face, float size)
    {
        using var font = Font(text, face, size);
        var glyphs = font.GetGlyphs(text);
        return font.GetGlyphWidths(glyphs).Sum() + (glyphs.Length * Tracking(face) * size * Cm);
    }

    /// <summary>
    /// Prints one line and returns where it ended. <paramref name="from"/> says
    /// which point of the line stands at x: 0 its beginning, 1 its end.
    /// </summary>
    private float Print(SKCanvas canvas, SKPaint ink, string text, SKTypeface face, float size, float x, float baseline, float? tracking = null, float from = 0)
    {
        using var font = Font(text, face, size);
        var glyphs = font.GetGlyphs(text);
        if (glyphs.Length == 0)
        {
            return x;
        }

        var gap = (tracking ?? Tracking(face)) * size * Cm;
        var widths = font.GetGlyphWidths(glyphs);
        var whole = widths.Sum() + (gap * (glyphs.Length - 1));

        var places = new float[glyphs.Length];
        var at = x - (from * whole);
        for (var i = 0; i < glyphs.Length; i++)
        {
            places[i] = at;
            at += widths[i] + gap;
        }

        using var builder = new SKTextBlobBuilder();
        builder.AddHorizontalRun(glyphs, font, places, baseline);
        using var line = builder.Build();
        canvas.DrawText(line, 0, 0, ink);

        return at - gap;
    }

    /// <summary>A sign the display face does not have is printed in the plain one, and not as an empty box.</summary>
    private SKFont Font(string text, SKTypeface face, float size)
    {
        var font = new SKFont(face, size * Cm)
        {
            Edging = SKFontEdging.Antialias,
            Hinting = SKFontHinting.None,
            Subpixel = true,
        };
        if (!font.ContainsGlyphs(text))
        {
            font.Typeface = _text;
        }

        return font;
    }

    private static SKData Resource(string name)
    {
        using var stream = typeof(TicketPicture).Assembly.GetManifestResourceStream($"ticket/{name}")
            ?? throw new InvalidOperationException($"The ticket's {name} is not built into the server.");
        return SKData.Create(stream);
    }

    public void Dispose()
    {
        _paper.Dispose();
        _display.Dispose();
        _text.Dispose();
        _drawn.Dispose();
    }
}
