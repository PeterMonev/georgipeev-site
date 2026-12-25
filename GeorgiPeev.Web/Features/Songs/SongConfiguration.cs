using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GeorgiPeev.Web.Features.Songs;

internal sealed class SongConfiguration : IEntityTypeConfiguration<Song>
{
    public void Configure(EntityTypeBuilder<Song> builder)
    {
        builder.ToTable("songs");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();

        builder.Property<uint>("xmin")
            .HasColumnName("xmin")
            .HasColumnType("xid")
            .ValueGeneratedOnAddOrUpdate()
            .IsConcurrencyToken();

        // A YouTube id is eleven characters and has been for twenty years;
        // the column is wider than that so the site does not need a migration
        // the day it is not.
        builder.Property(s => s.YouTubeId).HasMaxLength(40);
        builder.Property(s => s.SpotifyUrl).HasMaxLength(400);

        builder.HasIndex(s => new { s.IsPublished, s.SortOrder });

        builder.OwnsOne(s => s.Title, t =>
        {
            t.Property(p => p.Bg).HasMaxLength(200);
            t.Property(p => p.En).HasMaxLength(200);
        });
    }
}
