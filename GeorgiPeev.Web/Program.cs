using System.IO.Compression;
using System.Threading.RateLimiting;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Features.About;
using GeorgiPeev.Web.Features.Auth;
using GeorgiPeev.Web.Features.Concerts;
using GeorgiPeev.Web.Features.Enquiries;
using GeorgiPeev.Web.Features.News;
using GeorgiPeev.Web.Features.Overview;
using GeorgiPeev.Web.Features.Photos;
using GeorgiPeev.Web.Features.Seo;
using GeorgiPeev.Web.Features.Site;
using GeorgiPeev.Web.Features.Songs;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
var builder = WebApplication.CreateBuilder(args);

// ---- services: everything registered here must come before Build() ----

// How much anybody may send in one request. The longest thing the site is ever
// told is a news story, some forty kilobytes; the default is thirty megabytes,
// which a few strangers could fill the memory with. Uploading a picture has a
// limit of its own, see PhotoAdminEndpoints.
builder.WebHost.ConfigureKestrel(kestrel => kestrel.Limits.MaxRequestBodySize = 256 * 1024);

// Fail loudly and early. A missing connection string surfaces here, as one
// readable sentence, instead of thirty frames deep inside Npgsql with an empty
// server name and no hint about where the value was supposed to come from.
var connectionString = builder.Configuration.GetConnectionString("Db")
    ?? throw new InvalidOperationException(
        "Connection string 'Db' was not found. Locally it comes from User Secrets " +
        "(right-click the project -> Manage User Secrets). On a server it comes " +
        "from the ConnectionStrings__Db environment variable. Note that User " +
        "Secrets are only loaded when ASPNETCORE_ENVIRONMENT is Development.");

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(connectionString)
    .UseSnakeCaseNamingConvention());

// Injected instead of calling DateTimeOffset.UtcNow anywhere. Tests replace it
// with a fake clock; production code never notices the difference.
builder.Services.AddSingleton(TimeProvider.System);

// The sign-in cookie is sealed with a key the server makes for itself. By
// default that key is a file in the container, and the container is thrown away
// on every deployment and every time the free plan puts it to sleep: each time
// everybody signed in would be signed out. In the database it outlives them.
//
// The name is part of the seal. Without one it is the folder the app runs
// from, so moving to another server would quietly do the same damage.
//
// The keys lie there unencrypted, next to the password hashes. Whoever can read
// that database can already do worse than borrow a session.
builder.Services.AddDataProtection()
    .SetApplicationName("georgipeev")
    .PersistKeysToDbContext<AppDbContext>();

// IdentityCore rather than the full AddIdentity: no Razor login pages, no
// default UI. We expose sign-in as JSON endpoints and the React app owns the form.
builder.Services
    .AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 12;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(30);
    })
    .AddRoles<IdentityRole<Guid>>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager();

builder.Services
    .AddAuthentication(IdentityConstants.ApplicationScheme)
    .AddIdentityCookies();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "gp.auth";
    // HttpOnly: JavaScript cannot read the cookie, so a script injected into the
    // page cannot steal the session. This is the whole argument for cookies over
    // tokens in a same-origin app.
    options.Cookie.HttpOnly = true;
    // Strict: the browser only sends the cookie on requests that start from our
    // own site. A form on another site posting to /api/admin gets no cookie at all.
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromDays(14);
    options.SlidingExpiration = true;

    // An API answers 401 and 403. Redirecting a JSON client to an HTML login
    // page is the default, and it is wrong for us.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

builder.Services.AddAuthorization();

// A ceiling on the two endpoints strangers may write to: the enquiry form and
// the sign-in.
//
// Counted per address, not for the site as a whole: a single shared window
// would let one script lock everybody else out of the form for ten minutes,
// which is a denial of service rather than a defence against one. Behind
// Render the real address arrives in X-Forwarded-For, which the forwarded
// headers middleware above has already turned into the connection address.
//
// Five in ten minutes is far more than anyone booking a concert needs and far
// less than a script wants. The number is configurable because the right one
// depends on the site, and because the tests need it out of the way.
var enquiriesPerWindow = builder.Configuration.GetValue("Enquiries:PerWindow", 5);

// An account locks after five wrong passwords by itself. This is about the
// work: one check of a password is meant to be slow, and a tenth of a processor
// has no time for a script that asks for a thousand of them.
var loginsPerWindow = builder.Configuration.GetValue("Logins:PerWindow", 10);

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(EnquiryEndpoints.RateLimit, context => PerAddress(context, enquiriesPerWindow));
    options.AddPolicy(AuthEndpoints.RateLimit, context => PerAddress(context, loginsPerWindow));

    static RateLimitPartition<string> PerAddress(HttpContext context, int permits) =>
        RateLimitPartition.GetFixedWindowLimiter(
            // No address at all (a direct call in a test) is one partition of
            // its own rather than an exemption.
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = TimeSpan.FromMinutes(10),
                QueueLimit = 0,
            });
});

// What the form collects is not kept for ever: see EnquiryRetention.
builder.Services.AddHostedService<EnquiryRetention>();

// Scripts, styles and pages travel packed: the site's own script goes from 270
// kilobytes to 85, and on a phone in a concert hall that is the difference
// between seeing the site and waiting for it. Pictures and fonts are packed
// already.
//
// The list is written out rather than taken from the defaults, for what is NOT
// on it: JSON. How well an answer packs says something about what is in it, so
// one that holds a secret next to text an attacker chose can be guessed a
// letter at a time by watching its size (the attack is called BREACH, and it is
// why https has to be asked for by name below). Our secrets live behind the
// admin's cookie, and every one of them leaves as JSON. Nothing listed here
// holds any: these are the same bytes for everybody who asks.
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes =
    [
        "text/html",
        "text/css",
        "text/javascript",
        "text/plain",
        "application/xml",
        "image/svg+xml",
        "application/manifest+json",
    ];
});

// The default is the fastest level, meant for answers that are made anew each
// time. Ours are mostly files a browser then keeps for a year, so the few extra
// milliseconds are paid once. The smallest size of all is another matter: on a
// fast computer it took the same script 370 milliseconds instead of 8, and the
// free server has a tenth of a processor.
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Optimal);
builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = CompressionLevel.Optimal);

// Pictures: one interface, two homes. The disk while developing, Cloudflare
// R2 in production — chosen by Photos:Storage. Choosing R2 without its keys
// is refused at start-up, not discovered at the first upload.
builder.Services.AddOptions<PhotoOptions>()
    .Bind(builder.Configuration.GetSection(PhotoOptions.Section))
    .Validate(o => !o.UsesR2 || o.R2?.IsComplete == true,
        "Photos:Storage is R2 but Photos:R2 (Endpoint, Bucket, AccessKey, SecretKey, PublicBaseUrl) is incomplete.")
    .ValidateOnStart();

if (builder.Configuration.GetSection(PhotoOptions.Section).Get<PhotoOptions>()?.UsesR2 == true)
{
    builder.Services.AddSingleton<IPhotoStorage, R2PhotoStorage>();
}
else
{
    builder.Services.AddSingleton<IPhotoStorage, DiskPhotoStorage>();
}

builder.Services.AddSingleton<PhotoProcessor>();

// The pictures of the songs are YouTube's, and are passed on from here.
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<SongStills>(client =>
{
    client.BaseAddress = SongStills.Source;
    client.Timeout = TimeSpan.FromSeconds(8);
    client.MaxResponseContentBufferSize = SongStills.MaxBytes;
});

// Holds the paper and the letters in memory, so there is one of it.
builder.Services.AddSingleton<TicketPicture>();

// Scoped like the DbContext it reads from: one per request.
builder.Services.AddScoped<PageMetaResolver>();
builder.Services.AddScoped<SiteReader>();

// The form parser has its own ceiling, separate from ours and above it, so that
// a picture that is too large is refused by our code, which says why, and not
// by the parser, which does not.
builder.Services.Configure<FormOptions>(options =>
    options.MultipartBodyLengthLimit = PhotoOptions.MaxRequestBytes);

// Minimal APIs validate request bodies against their DataAnnotations and
// answer 400 in the Problem Details format before a handler ever runs.
builder.Services.AddValidation();

// Make C#'s nullability real at the JSON boundary: a null where the type says
// non-null, or a missing required field, is rejected on the way in instead of
// becoming a NullReferenceException somewhere deep inside.
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.RespectNullableAnnotations = true;
    options.SerializerOptions.RespectRequiredConstructorParameters = true;
});

// Build() seals the container. Nothing added to builder.Services after this
// line is ever seen again.
var app = builder.Build();

// ---- pipeline and endpoints: everything below works on the built app ----

// On Render the TLS ends at their proxy and the request reaches us as plain
// http with X-Forwarded-Proto: https. Without this the app thinks it is on
// http: Secure cookies are never set and every absolute URL says http://.
// First in the pipeline, so everything after it sees the real scheme and IP.
var forwarded = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,

    // Each proxy on the way appends the address it heard from, so the visitor
    // is this many entries from the right. Too few and every visitor looks
    // like the same proxy; too many and a made-up entry sent by the visitor is
    // believed. Only a live request shows the right number: see DEPLOY.md.
    ForwardLimit = builder.Configuration.GetValue("Proxy:Hops", 1),
};

// Out of the box only a proxy on this very machine is believed, and Render's
// is not. Cleared with Clear(): an empty initialiser, KnownProxies = { }, adds
// nothing to the list and removes nothing from it. Safe because on Render the
// proxy is the only thing that can reach the app; on a VPS with a public port
// this must be narrowed to the reverse proxy's address.
forwarded.KnownIPNetworks.Clear();
forwarded.KnownProxies.Clear();
app.UseForwardedHeaders(forwarded);

// What a browser may do with our pages, files included.
app.UseSecurityHeaders();

// Ahead of everything that answers, files included: it works by standing between
// them and the browser, and cannot pack what has already gone past it.
app.UseResponseCompression();

// Wherever the accounts are configured, not only in development: on the
// server they arrive as environment variables and have to become real accounts
// on the first deployment, or nobody can sign in to the admin at all. The
// seeder does nothing when none are configured and skips any that already
// exist, so running it on every start is safe.
await AdminSeeder.EnsureAdminsAsync(app.Services, app.Configuration);

// And a site that opens with nothing on it is not one that can be shown to
// anybody. Done once, into a database where nothing has been written yet.
await FirstWords.EnsureWrittenAsync(app.Services, app.Configuration);

// Liveness probe. Render and netcup poll this every few seconds.
// Takes the clock from the container like everything else — a rule that holds
// only in most places is not a rule.
app.MapGet("/healthz", (TimeProvider clock) =>
    Results.Ok(new { status = "ok", utc = clock.GetUtcNow() }));

// Use UseStaticFiles, NOT MapStaticAssets.
// MapStaticAssets reads a manifest built at C# compile time. Vite's output is
// written after that, so it never appears in the manifest and every asset 404s.
//
// Vite puts a hash of the contents in the name of everything under /assets, so
// a file there never changes and may be kept for a year: a new deployment asks
// for new names. The fonts are the reason to care, being the heaviest of them.
//
// What lies under /art is named by hand, so a new picture can arrive under an
// old name. A day is long enough to turn pages without asking again, and short
// enough for everyone to see the new one tomorrow.
//
// The film of the home page is the exception. Its pictures only make sense
// together, and half of yesterday's film with half of today's would jump, so
// every new one gets a folder of its own: see EDITION in art/film.mjs.
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        var path = context.Context.Request.Path;
        if (path.StartsWithSegments("/assets") || path.StartsWithSegments("/art/film"))
        {
            context.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable";
        }
        else if (path.StartsWithSegments("/art"))
        {
            context.Context.Response.Headers.CacheControl = "public,max-age=86400";
        }
    },
});

// Pictures saved to disk are served from /media. Every key is written once
// and never changed, so the browser may cache a file forever. With R2 this
// block does nothing: the URLs point at R2 and never reach this server.
if (app.Services.GetRequiredService<IPhotoStorage>() is DiskPhotoStorage disk)
{
    Directory.CreateDirectory(disk.Root);
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(disk.Root),
        RequestPath = "/media",
        OnPrepareResponse = context =>
            context.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable",
    });
}

// Before authentication: a request that is over the limit is turned away
// without the work of reading a cookie or touching the database.
app.UseRateLimiter();

// Order matters: authentication decodes the cookie into a principal,
// authorization then checks it against RequireAuthorization on each endpoint.
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();

app.MapConcertEndpoints();
app.MapConcertAdminEndpoints();

app.MapNewsEndpoints();
app.MapNewsAdminEndpoints();
app.MapPhotoEndpoints();
app.MapPhotoAdminEndpoints();
app.MapAboutEndpoints();
app.MapAboutAdminEndpoints();
app.MapEnquiryEndpoints();
app.MapEnquiryAdminEndpoints();
app.MapSongEndpoints();
app.MapSongAdminEndpoints();
app.MapOverviewEndpoints();
app.MapSiteEndpoints();

// Before the fallback: these are real files to a crawler, not pages of the
// app, and the fallback would otherwise hand them the HTML.
app.MapSitemapEndpoints();

// Anything that is not a file and not an API route returns index.html with
// that page's meta tags in it. From there the React router takes over.
app.MapSeoFallback();

await app.RunAsync();
