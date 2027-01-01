using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Hosting;

namespace GeorgiPeev.Web.Tests.Auth;

[Collection(SharedApp.Name)]
public sealed class SignInTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(TestApp.AdminEmail)]
    [InlineData("nobody@example.test")]
    public async Task A_wrong_password_and_an_unknown_address_get_the_same_answer(string email)
    {
        var response = await TryAsync(app.CreateClient(), email, "not the password");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsByteArrayAsync(Cancel));
    }

    [Fact]
    public async Task A_password_nobody_has_is_refused_unread()
    {
        var response = await TryAsync(app.CreateClient(), TestApp.AdminEmail, new string('a', 257));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Whoever_keeps_guessing_is_told_to_wait()
    {
        await using var server = app.WithWebHostBuilder(builder => builder.UseSetting("Logins:PerWindow", "2"));
        var guesser = server.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await TryAsync(guesser, "nobody@example.test", "one")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await TryAsync(guesser, "nobody@example.test", "two")).StatusCode);

        // The right password does not help any more, and the page still opens.
        Assert.Equal(
            HttpStatusCode.TooManyRequests,
            (await TryAsync(guesser, TestApp.AdminEmail, TestApp.AdminPassword)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await guesser.GetAsync("/", Cancel)).StatusCode);
    }

    private static Task<HttpResponseMessage> TryAsync(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/auth/login", new { email, password }, Cancel);
}
