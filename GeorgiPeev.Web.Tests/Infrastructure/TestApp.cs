using System.Net.Http.Json;
using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace GeorgiPeev.Web.Tests.Infrastructure;

/// <summary>
/// The whole site, started once per test class against a throwaway Postgres
/// running in Docker. Tests talk to it over HTTP exactly as the browser does,
/// so a passing test means the cookie, the validation, the SQL and the JSON
/// all agreed — not that four separate mocks did.
/// </summary>
public sealed class TestApp : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "test@admin.local";
    public const string AdminPassword = "Test-Password-123!";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    /// <summary>Uploaded pictures and a stand-in index.html land here and go away with the container.</summary>
    private readonly string _root = Path.Combine(Path.GetTempPath(), "georgipeev-tests", Guid.NewGuid().ToString("N"));

    /// <summary>
    /// The real index.html is Vite's output and is not in the repository. The
    /// SEO fallback only needs a head to write into, so the tests bring one.
    /// </summary>
    public const string IndexHtml =
        "<!doctype html><html lang=\"bg\"><head><meta charset=\"UTF-8\" /><title>Георги Пеев</title></head><body><div id=\"root\"></div></body></html>";

    public TestApp()
    {
        // The auth cookie is marked Secure, and a cookie jar refuses to send
        // such a cookie over http. The in-memory server never touches TLS, so
        // pretending to be https costs nothing and makes sign-in work.
        ClientOptions.BaseAddress = new Uri("https://localhost");
    }

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();

        // The app seeds the admin account on start-up and needs the Identity
        // tables for that, so the schema goes in before the app is built.
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(_postgres.GetConnectionString())
            .UseSnakeCaseNamingConvention()
            .Options;

        await using var db = new AppDbContext(options);
        await db.Database.MigrateAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        var webRoot = Path.Combine(_root, "wwwroot");
        Directory.CreateDirectory(webRoot);
        File.WriteAllText(Path.Combine(webRoot, "index.html"), IndexHtml);
        builder.UseWebRoot(webRoot);

        // Same code path as F5: Development means the seeder runs. The values
        // below are configuration, exactly like User Secrets would be.
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:Db", _postgres.GetConnectionString());

        // Every request in a test comes from the same nowhere, so they all land
        // in one rate-limiting partition. The ceiling is lifted here rather
        // than switched off, so the middleware is still in the pipeline being
        // exercised.
        builder.UseSetting("Enquiries:PerWindow", "1000");
        builder.UseSetting("Logins:PerWindow", "1000");
        // Tests begin with an empty site. FirstWordsTests asks for the words itself.
        builder.UseSetting("FirstWords", "false");
        builder.UseSetting("Admins:0:Email", AdminEmail);
        builder.UseSetting("Admins:0:Password", AdminPassword);
        // The developer's User Secrets may point at R2; tests always use the disk.
        builder.UseSetting("Photos:Storage", "Disk");
        builder.UseSetting("Photos:DiskRoot", Path.Combine(_root, "media"));
    }

    /// <summary>A client that has already signed in and carries the cookie.</summary>
    public async Task<HttpClient> SignedInClientAsync()
    {
        var client = CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = AdminEmail, password = AdminPassword },
            TestContext.Current.CancellationToken);
        response.EnsureSuccessStatusCode();

        return client;
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
        Directory.Delete(_root, recursive: true);
    }
}
