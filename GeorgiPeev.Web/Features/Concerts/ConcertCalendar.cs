using System.Globalization;
using System.Text;

namespace GeorgiPeev.Web.Features.Concerts;

/// <summary>
/// One concert as a calendar file.
///
/// A date on a page has to be copied by hand into a telephone, which is where
/// most people give up. A file that a calendar opens is one tap instead, and
/// it is the same file for every calendar: iCalendar is what Google, Apple and
/// Outlook all read.
/// </summary>
internal static class ConcertCalendar
{
    /// <summary>
    /// How long a concert is taken to be. The site does not ask Georgi for an
    /// end time — he rarely knows it — and an event with no length at all
    /// shows as a single moment, which is worse than being roughly right.
    /// </summary>
    private static readonly TimeSpan Length = TimeSpan.FromHours(2);

    public static string For(ConcertDetail concert, DateTimeOffset now)
    {
        var lines = new List<string>
        {
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            // Who wrote the file. Calendars show this nowhere; it is for
            // whoever ends up debugging one.
            "PRODID:-//Georgi Peev//Concerts//BG",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            // Stable across downloads: a calendar that already holds this
            // event updates it instead of adding a second copy.
            $"UID:{concert.Slug}@georgipeev",
            $"DTSTAMP:{Stamp(now)}",
            $"DTSTART:{Stamp(concert.StartsAt)}",
            $"DTEND:{Stamp(concert.StartsAt + Length)}",
            Fold($"SUMMARY:{Escape(Title(concert))}"),
            Fold($"LOCATION:{Escape($"{concert.Venue}, {concert.City}")}"),
        };

        var description = Description(concert);
        if (description != "")
        {
            lines.Add(Fold($"DESCRIPTION:{Escape(description)}"));
        }

        lines.Add("END:VEVENT");
        lines.Add("END:VCALENDAR");

        // CRLF, and a trailing one: the format says so, and the strictest
        // readers mean it.
        return string.Join("\r\n", lines) + "\r\n";
    }

    private static string Title(ConcertDetail concert) =>
        concert.Note == "" ? $"Георги Пеев — {concert.Venue}" : $"Георги Пеев — {concert.Note}";

    private static string Description(ConcertDetail concert) =>
        concert.Description != "" ? concert.Description : concert.Note;

    /// <summary>UTC, to the second, in the shape the format wants: 20270509T180000Z.</summary>
    private static string Stamp(DateTimeOffset moment) =>
        moment.UtcDateTime.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture);

    /// <summary>
    /// Commas, semicolons and backslashes separate things in this format, and
    /// a newline ends a line. Inside a value they have to be spelled out.
    /// </summary>
    private static string Escape(string text) => text
        .Replace("\\", "\\\\", StringComparison.Ordinal)
        .Replace(";", "\\;", StringComparison.Ordinal)
        .Replace(",", "\\,", StringComparison.Ordinal)
        .Replace("\r\n", "\\n", StringComparison.Ordinal)
        .Replace("\n", "\\n", StringComparison.Ordinal);

    /// <summary>
    /// Breaks a long line the way the format requires: at 75 octets, with the
    /// next line starting with a space.
    ///
    /// Counted in octets, not characters, because the text is Bulgarian and
    /// every letter of it takes two — and never between the two halves of a
    /// letter, which would leave a calendar reading mojibake.
    /// </summary>
    private static string Fold(string line)
    {
        const int limit = 73;

        var bytes = Encoding.UTF8.GetByteCount(line);
        if (bytes <= limit)
        {
            return line;
        }

        var folded = new StringBuilder();
        var used = 0;

        foreach (var rune in line.EnumerateRunes())
        {
            var size = Encoding.UTF8.GetByteCount(rune.ToString());

            if (used + size > limit)
            {
                folded.Append("\r\n ");
                used = 1;
            }

            folded.Append(rune);
            used += size;
        }

        return folded.ToString();
    }
}
