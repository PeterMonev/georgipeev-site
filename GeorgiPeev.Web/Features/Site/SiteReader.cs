using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.Photos;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Site;

/// <summary>A photograph in its spot, in both languages: it is sent once, for whichever is read.</summary>
public sealed record PlacedPhoto(
    Guid Id,
    Localized Alt,
    int Width,
    int Height,
    double FocusX,
    double FocusY,
    PhotoUrls Urls);

/// <summary>What Georgi has changed: the texts by key, and the photographs by spot.</summary>
public sealed record SiteView(
    IReadOnlyDictionary<string, Localized> Words,
    IReadOnlyDictionary<string, PlacedPhoto> Photos)
{
    /// <summary>The Bulgarian text as it stands now, his or the first one.</summary>
    public string Say(string key) => Words.TryGetValue(key, out var changed) ? changed.Bg : SiteCatalog.Words[key].Bg;

    /// <summary>The same in English. What has no English is read in Bulgarian, here as everywhere.</summary>
    public string SayInEnglish(string key) => !Words.TryGetValue(key, out var changed)
        ? SiteCatalog.Words[key].En
        : changed.En != "" ? changed.En : changed.Bg;
}

/// <summary>
/// Reads it, once for a request: the title of the page and the page itself are
/// made from the same answer.
/// </summary>
internal sealed class SiteReader(AppDbContext db, IPhotoStorage storage)
{
    private SiteView? _read;

    public async Task<SiteView> ReadAsync(CancellationToken cancellationToken)
    {
        if (_read is not null)
        {
            return _read;
        }

        var words = await db.SiteWords.AsNoTracking().ToListAsync(cancellationToken);
        var photos = await db.SitePhotos
            .AsNoTracking()
            .Join(db.Photos, s => s.PhotoId, p => p.Id, (s, p) => new { s.Place, Photo = p })
            .ToListAsync(cancellationToken);

        return _read = new SiteView(
            // A text that has since left the site is kept, and not sent.
            words.Where(w => SiteCatalog.Words.ContainsKey(w.Key)).ToDictionary(w => w.Key, w => w.Text),
            photos.ToDictionary(p => p.Place, p => ToPlaced(p.Photo)));
    }

    /// <summary>After a save, so that the answer to it is what was saved.</summary>
    public Task<SiteView> ReadAgainAsync(CancellationToken cancellationToken)
    {
        _read = null;
        return ReadAsync(cancellationToken);
    }

    private PlacedPhoto ToPlaced(Photo p) => new(
        p.Id, p.Alt, p.Width, p.Height, p.FocusX, p.FocusY,
        new PhotoUrls(
            storage.UrlFor(PhotoProcessor.KeyFor(p.Id, PhotoProcessor.Sizes[0])),
            storage.UrlFor(PhotoProcessor.KeyFor(p.Id, PhotoProcessor.Sizes[1])),
            storage.UrlFor(PhotoProcessor.KeyFor(p.Id, PhotoProcessor.Sizes[2]))));
}
