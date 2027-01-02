using System.IO.Compression;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace GeorgiPeev.Web.Tests.Infrastructure;

/// <summary>
/// How things travel: what is packed on the way, what must not be, and how
/// long a browser may keep what it was given.
/// </summary>
[Collection(SharedApp.Name)]
public sealed class DeliveryTests(TestApp app)
{
    private static readonly string Script = string.Concat(Enumerable.Repeat("const song = 'a line that repeats';\n", 200));

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData("br")]
    [InlineData("gzip")]
    public async Task A_script_arrives_packed_and_whole(string encoding)
    {
        var address = await PutFileAsync("assets", "app.js", Script);

        var response = await SendAsync(HttpMethod.Get, address, encoding);
        var packed = await response.Content.ReadAsByteArrayAsync(Cancel);

        Assert.Equal([encoding], response.Content.Headers.ContentEncoding);
        // A cache on the way must not hand the packed copy to somebody who
        // never said they could open it.
        Assert.Contains("Accept-Encoding", response.Headers.Vary);
        Assert.True(packed.Length < Script.Length / 4, $"{packed.Length} of {Script.Length} bytes");
        Assert.Equal(Script, Unpack(packed, encoding));
        // Packing must not cost the file its year in the cache.
        Assert.Equal("public, max-age=31536000, immutable", response.Headers.CacheControl?.ToString());
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/sitemap.xml")]
    [InlineData("/robots.txt")]
    public async Task A_page_and_what_crawlers_read_arrive_packed(string address)
    {
        var response = await SendAsync(HttpMethod.Get, address, "br");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(["br"], response.Content.Headers.ContentEncoding);
    }

    [Fact]
    public async Task Whoever_cannot_unpack_gets_the_file_as_it_is()
    {
        var address = await PutFileAsync("assets", "app.js", Script);

        var response = await app.CreateClient().GetAsync(address, Cancel);

        Assert.Empty(response.Content.Headers.ContentEncoding);
        Assert.Equal(Script, await response.Content.ReadAsStringAsync(Cancel));
    }

    [Theory]
    [InlineData("/api/concerts")]
    [InlineData("/api/photos")]
    [InlineData("/api/auth/me")]
    [InlineData("/api/admin/enquiries")]
    public async Task An_answer_of_the_api_is_never_packed(string address)
    {
        var admin = await app.SignedInClientAsync();

        var response = await SendAsync(HttpMethod.Get, address, "br, gzip", admin);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        Assert.Empty(response.Content.Headers.ContentEncoding);
    }

    [Fact]
    public async Task A_part_of_a_file_is_sent_as_it_is()
    {
        var address = await PutFileAsync("assets", "app.js", Script);

        var response = await SendAsync(HttpMethod.Get, address, "br", range: new RangeHeaderValue(6, 9));

        Assert.Equal(HttpStatusCode.PartialContent, response.StatusCode);
        Assert.Empty(response.Content.Headers.ContentEncoding);
        Assert.Equal("song", await response.Content.ReadAsStringAsync(Cancel));
    }

    [Fact]
    public async Task Asking_only_about_a_file_still_works()
    {
        var address = await PutFileAsync("assets", "app.js", Script);

        var response = await SendAsync(HttpMethod.Head, address, "br");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/javascript", response.Content.Headers.ContentType?.MediaType);
        Assert.Empty(await response.Content.ReadAsByteArrayAsync(Cancel));
    }

    [Fact]
    public async Task The_art_is_kept_for_a_day_and_not_for_a_year()
    {
        var address = await PutFileAsync("art", "record.webp", "not really a picture");

        var response = await SendAsync(HttpMethod.Get, address, "br");

        Assert.Equal("public, max-age=86400", response.Headers.CacheControl?.ToString());
        // A picture is packed already; packing it again only costs time.
        Assert.Empty(response.Content.Headers.ContentEncoding);
    }

    [Fact]
    public async Task A_picture_of_the_film_is_kept_for_a_year()
    {
        var address = await PutFileAsync(Path.Combine("art", "film", "1", "wide"), "ride.webp", "not really a picture");

        var response = await SendAsync(HttpMethod.Get, address, "br");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("public, max-age=31536000, immutable", response.Headers.CacheControl?.ToString());
    }

    [Theory]
    [InlineData("/", HttpStatusCode.OK)]
    [InlineData("/no-such-page", HttpStatusCode.NotFound)]
    [InlineData("/api/concerts", HttpStatusCode.OK)]
    [InlineData("/api/auth/me", HttpStatusCode.Unauthorized)]
    public async Task Every_answer_says_what_the_browser_may_do_with_it(string address, HttpStatusCode status)
    {
        var response = await app.CreateClient().GetAsync(address, Cancel);

        Assert.Equal(status, response.StatusCode);
        var policy = Assert.Single(response.Headers.GetValues("Content-Security-Policy"));
        Assert.Contains("default-src 'self'", policy, StringComparison.Ordinal);
        Assert.Contains("frame-ancestors 'none'", policy, StringComparison.Ordinal);
        Assert.DoesNotContain("ytimg", policy, StringComparison.Ordinal);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
    }

    private async Task<string> PutFileAsync(string folder, string name, string content)
    {
        var root = app.Services.GetRequiredService<IWebHostEnvironment>().WebRootPath;
        Directory.CreateDirectory(Path.Combine(root, folder));

        // A name of its own each time: the tests share one server, and one of
        // them rewriting a file while another reads it is a failure to chase.
        var unique = $"{Guid.NewGuid():N}-{name}";
        await File.WriteAllTextAsync(Path.Combine(root, folder, unique), content, Cancel);
        return $"/{folder.Replace('\\', '/')}/{unique}";
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpMethod method, string address, string encodings, HttpClient? client = null, RangeHeaderValue? range = null)
    {
        using var request = new HttpRequestMessage(method, address);
        request.Headers.TryAddWithoutValidation("Accept-Encoding", encodings);
        request.Headers.Range = range;
        return await (client ?? app.CreateClient()).SendAsync(request, Cancel);
    }

    private static string Unpack(byte[] packed, string encoding)
    {
        using var source = new MemoryStream(packed);
        using Stream stream = encoding == "br"
            ? new BrotliStream(source, CompressionMode.Decompress)
            : new GZipStream(source, CompressionMode.Decompress);
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd();
    }
}
