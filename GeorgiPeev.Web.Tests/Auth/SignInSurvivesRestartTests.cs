using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Data;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Auth;

[Collection(SharedApp.Name)]
public sealed class SignInSurvivesRestartTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task The_key_behind_the_cookie_is_kept_in_the_database()
    {
        await app.SignedInClientAsync();

        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        Assert.NotEmpty(await db.DataProtectionKeys.AsNoTracking().ToListAsync(Cancel));
    }

    [Fact]
    public async Task A_cookie_from_one_server_is_good_on_the_next_one()
    {
        var signIn = await app.CreateClient().PostAsJsonAsync(
            "/api/auth/login",
            new { email = TestApp.AdminEmail, password = TestApp.AdminPassword },
            Cancel);
        var cookie = Assert.Single(signIn.Headers.GetValues("Set-Cookie")).Split(';')[0];

        // A second server on the same database, started in another folder: what
        // a new deployment is, or the move from Render to a VPS.
        var folder = Directory.CreateTempSubdirectory("georgipeev-next-");
        try
        {
            await using var next = app.WithWebHostBuilder(builder => builder.UseContentRoot(folder.FullName));

            var request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
            request.Headers.Add("Cookie", cookie);
            var me = await next.CreateClient().SendAsync(request, Cancel);

            Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        }
        finally
        {
            folder.Delete(recursive: true);
        }
    }
}
