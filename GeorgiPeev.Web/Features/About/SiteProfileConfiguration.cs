using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GeorgiPeev.Web.Features.About;

internal sealed class SiteProfileConfiguration : IEntityTypeConfiguration<SiteProfile>
{
    public void Configure(EntityTypeBuilder<SiteProfile> builder)
    {
        builder.ToTable("site_profile");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();

        // The same optimistic locking as everywhere else: Postgres's own row
        // version, so two open admin tabs cannot overwrite each other in
        // silence.
        builder.Property<uint>("xmin")
            .HasColumnName("xmin")
            .HasColumnType("xid")
            .ValueGeneratedOnAddOrUpdate()
            .IsConcurrencyToken();

        builder.OwnsOne(p => p.Bio, b =>
        {
            b.Property(x => x.Bg).HasMaxLength(6000);
            b.Property(x => x.En).HasMaxLength(6000);
        });

        foreach (var link in new[]
                 {
                     nameof(SiteProfile.SpotifyUrl),
                     nameof(SiteProfile.AppleMusicUrl),
                     nameof(SiteProfile.YouTubeUrl),
                     nameof(SiteProfile.InstagramUrl),
                     nameof(SiteProfile.FacebookUrl),
                 })
        {
            builder.Property<string?>(link).HasMaxLength(400);
        }
    }
}
