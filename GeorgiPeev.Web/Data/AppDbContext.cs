using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Features.Auth;
using GeorgiPeev.Web.Features.Enquiries;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.News;
using GeorgiPeev.Web.Features.Photos;
using GeorgiPeev.Web.Features.Site;
using GeorgiPeev.Web.Features.Songs;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<Concert> Concerts => Set<Concert>();
    public DbSet<NewsItem> News => Set<NewsItem>();
    public DbSet<Photo> Photos => Set<Photo>();

    /// <summary>The songs, in the order Georgi puts them.</summary>
    public DbSet<Song> Songs => Set<Song>();

    /// <summary>Requests to sing somewhere, as they arrive from the site.</summary>
    public DbSet<Enquiry> Enquiries => Set<Enquiry>();

    /// <summary>The biography and the links: one row, always.</summary>
    public DbSet<SiteProfile> Profile => Set<SiteProfile>();

    /// <summary>The texts of the pages that Georgi has changed.</summary>
    public DbSet<SiteWord> SiteWords => Set<SiteWord>();

    /// <summary>The photographs he has chosen for a particular spot.</summary>
    public DbSet<SitePhoto> SitePhotos => Set<SitePhoto>();

    /// <summary>The keys the sign-in cookies are sealed with. Written and read by ASP.NET alone.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // Identity maps its own seven tables first. Our configurations come
        // after, so they can never be silently overridden by the base class.
        base.OnModelCreating(builder);

        // Identity names its tables explicitly (AspNetUsers and so on), and an
        // explicit name is never touched by the naming convention. Override
        // them here so the schema has one style instead of two — and shorter
        // names than the convention would have produced anyway.
        builder.Entity<AppUser>().ToTable("users");
        builder.Entity<IdentityRole<Guid>>().ToTable("roles");
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("user_claims");
        builder.Entity<IdentityUserRole<Guid>>().ToTable("user_roles");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("user_logins");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("user_tokens");
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable("role_claims");

        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
