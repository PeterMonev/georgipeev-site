using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Photos;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GeorgiPeev.Web.Features.Site;

/// <summary>
/// A text of the site that Georgi has changed. The ones he has not touched
/// have no row: they are read from the catalogue, and can still be improved
/// there.
/// </summary>
public sealed class SiteWord
{
    public required string Key { get; init; }

    public required Localized Text { get; set; }
}

/// <summary>
/// A photograph chosen for one spot. A spot without a row is filled from the
/// gallery by the page itself. Deleting the photograph empties its spots.
/// </summary>
public sealed class SitePhoto
{
    public required string Place { get; init; }

    public required Guid PhotoId { get; set; }
}

internal sealed class SiteWordConfiguration : IEntityTypeConfiguration<SiteWord>
{
    public void Configure(EntityTypeBuilder<SiteWord> builder)
    {
        builder.ToTable("site_words");
        builder.HasKey(w => w.Key);
        builder.Property(w => w.Key).HasMaxLength(60);
        builder.OwnsOne(w => w.Text, t =>
        {
            t.Property(x => x.Bg).HasMaxLength(SiteCatalog.LongestText);
            t.Property(x => x.En).HasMaxLength(SiteCatalog.LongestText);
        });
    }
}

internal sealed class SitePhotoConfiguration : IEntityTypeConfiguration<SitePhoto>
{
    public void Configure(EntityTypeBuilder<SitePhoto> builder)
    {
        builder.ToTable("site_photos");
        builder.HasKey(p => p.Place);
        builder.Property(p => p.Place).HasMaxLength(60);
        builder.HasOne<Photo>().WithMany().HasForeignKey(p => p.PhotoId).OnDelete(DeleteBehavior.Cascade);
    }
}
