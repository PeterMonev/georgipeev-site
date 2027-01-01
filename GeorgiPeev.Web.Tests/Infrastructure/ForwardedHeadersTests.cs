using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Infrastructure;

/// <summary>
/// On the server TLS ends at the host's proxy, and who is asking and how is
/// only known from the headers that proxy adds.
/// </summary>
[Collection(SharedApp.Name)]
public sealed class ForwardedHeadersTests(TestApp app)
{
    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Addresses_are_https_when_the_proxy_was_asked_over_https()
    {
        await using var server = BehindProxies(hops: 1);
        using var request = new HttpRequestMessage(HttpMethod.Get, "/sitemap.xml");
        request.Headers.Add("X-Forwarded-Proto", "https");

        var response = await Visitor(server).SendAsync(request, Cancel);
        var sitemap = await response.Content.ReadAsStringAsync(Cancel);

        Assert.Contains("<loc>https://localhost/concerts</loc>", sitemap, StringComparison.Ordinal);
        Assert.DoesNotContain("<loc>http://", sitemap, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Each_visitor_has_a_count_of_their_own()
    {
        await using var server = BehindProxies(hops: 1);

        Assert.Equal(HttpStatusCode.BadRequest, await EnquireAsync(server, "198.51.100.1"));
        Assert.Equal(HttpStatusCode.TooManyRequests, await EnquireAsync(server, "198.51.100.1"));

        // Somebody else, through the same proxy, is not turned away for it.
        Assert.Equal(HttpStatusCode.BadRequest, await EnquireAsync(server, "198.51.100.2"));
    }

    [Theory]
    [InlineData(1, "")]
    [InlineData(3, ", 192.0.2.10, 192.0.2.11")]
    public async Task A_made_up_address_does_not_buy_a_new_count(int hops, string proxies)
    {
        await using var server = BehindProxies(hops);

        // What the visitor sends comes first; the proxies append to it.
        Assert.Equal(HttpStatusCode.BadRequest, await EnquireAsync(server, $"203.0.113.1, 198.51.100.1{proxies}"));
        Assert.Equal(HttpStatusCode.TooManyRequests, await EnquireAsync(server, $"203.0.113.2, 198.51.100.1{proxies}"));
        Assert.Equal(HttpStatusCode.BadRequest, await EnquireAsync(server, $"203.0.113.1, 198.51.100.2{proxies}"));
    }

    private WebApplicationFactory<Program> BehindProxies(int hops) =>
        app.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Proxy:Hops", hops.ToString(System.Globalization.CultureInfo.InvariantCulture));
            builder.UseSetting("Enquiries:PerWindow", "1");
            builder.ConfigureTestServices(services => services.AddSingleton<IStartupFilter, BehindAProxy>());
        });

    /// <summary>Plain http, which is how a request reaches the app from the proxy.</summary>
    private static HttpClient Visitor(WebApplicationFactory<Program> server) =>
        server.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://localhost") });

    /// <summary>An empty enquiry: refused, so nothing is stored, but counted all the same.</summary>
    private static async Task<HttpStatusCode> EnquireAsync(WebApplicationFactory<Program> server, string forwardedFor)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/enquiries") { Content = JsonContent.Create(new { }) };
        request.Headers.Add("X-Forwarded-For", forwardedFor);

        var response = await Visitor(server).SendAsync(request, Cancel);
        return response.StatusCode;
    }
}
