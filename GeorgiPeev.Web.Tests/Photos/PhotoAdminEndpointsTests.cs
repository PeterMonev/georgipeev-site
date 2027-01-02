using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GeorgiPeev.Web.Common;
using GeorgiPeev.Web.Features.Photos;
using GeorgiPeev.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Http;
using SkiaSharp;

namespace GeorgiPeev.Web.Tests.Photos;

[Collection(SharedApp.Name)]
public sealed class PhotoAdminEndpointsTests(TestApp app)
{
    private const string Base = "/api/admin/photos";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task An_upload_is_stored_as_three_webp_variants()
    {
        var client = await app.SignedInClientAsync();

        var response = await client.PostAsync(Base, Picture(2000, 1500), Cancel);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var photo = await response.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);
        // 2000×1500 shrunk to fit 1600 on the long side, aspect ratio kept.
        Assert.Equal((1600, 1200), (photo.Width, photo.Height));

        // The files are really there, served as WebP, and the small one is small.
        var small = await client.GetAsync(photo.Urls.Small, Cancel);
        Assert.Equal(HttpStatusCode.OK, small.StatusCode);
        Assert.Equal("image/webp", small.Content.Headers.ContentType?.MediaType);
        Assert.InRange(small.Content.Headers.ContentLength ?? long.MaxValue, 1, 60_000);
    }

    [Theory]
    [InlineData(6000, 4000, 1600, 1067)]
    [InlineData(3024, 4032, 1200, 1600)]
    public async Task A_photograph_from_a_phone_keeps_every_pixel_the_site_shows(int width, int height, int shownWidth, int shownHeight)
    {
        var client = await app.SignedInClientAsync();

        // A JPEG this large is opened at a part of its size. Opened at too small
        // a part, the large variant would come out smaller than it should.
        var response = await client.PostAsync(Base, Picture(width, height), Cancel);

        var photo = await response.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);
        Assert.Equal((shownWidth, shownHeight), (photo.Width, photo.Height));
        using var large = SKBitmap.Decode(await client.GetByteArrayAsync(photo.Urls.Large, Cancel));
        Assert.Equal((shownWidth, shownHeight), (large.Width, large.Height));
    }

    [Fact]
    public async Task A_small_picture_is_never_upscaled()
    {
        var client = await app.SignedInClientAsync();

        var response = await client.PostAsync(Base, Picture(800, 600), Cancel);

        var photo = await response.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);
        Assert.Equal((800, 600), (photo.Width, photo.Height));
    }

    [Fact]
    public async Task Something_that_is_not_an_image_is_refused()
    {
        var client = await app.SignedInClientAsync();
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent("<html>not a picture</html>"u8.ToArray()), "file", "page.jpg" },
        };

        var response = await client.PostAsync(Base, form, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancel);
        Assert.NotNull(problem);
        Assert.Equal("NotAnImage", Assert.Single(problem.Errors["File"]));
    }

    [Fact]
    public async Task A_file_over_the_limit_is_refused_with_the_reason()
    {
        var client = await app.SignedInClientAsync();
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(new byte[21 * 1024 * 1024]), "file", "huge.jpg" },
        };

        var response = await client.PostAsync(Base, form, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancel);
        Assert.NotNull(problem);
        Assert.Equal("TooLarge", Assert.Single(problem.Errors["File"]));
    }

    [Fact]
    public async Task Deleting_removes_the_row_and_the_files()
    {
        var client = await app.SignedInClientAsync();
        var created = await client.PostAsync(Base, Picture(400, 400), Cancel);
        var photo = await created.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);

        var deleted = await client.DeleteAsync($"{Base}/{photo.Id}", Cancel);
        var again = await client.DeleteAsync($"{Base}/{photo.Id}", Cancel);
        var file = await client.GetAsync(photo.Urls.Large, Cancel);

        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, again.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, file.StatusCode);
    }

    [Fact]
    public async Task Alt_text_focus_and_visibility_can_be_changed()
    {
        var client = await app.SignedInClientAsync();
        var created = await client.PostAsync(Base, Picture(400, 400), Cancel);
        var photo = await created.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);

        var update = new PhotoUpdate(new Localized("На сцената", "On stage"), 0.25, 0.75, false);
        var response = await client.PutAsJsonAsync($"{Base}/{photo.Id}", update, Cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(updated);
        Assert.Equal(update.Alt, updated.Alt);
        Assert.Equal((0.25, 0.75, false), (updated.FocusX, updated.FocusY, updated.IsPublished));
        // Files and size are not the form's to change.
        Assert.Equal(photo.Urls, updated.Urls);
    }

    [Fact]
    public async Task A_focus_outside_the_picture_is_refused()
    {
        var client = await app.SignedInClientAsync();
        var created = await client.PostAsync(Base, Picture(400, 400), Cancel);
        var photo = await created.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(photo);

        var update = new PhotoUpdate(new Localized("", ""), 1.5, 0.5, true);
        var response = await client.PutAsJsonAsync($"{Base}/{photo.Id}", update, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>(Cancel);
        Assert.NotNull(problem);
        Assert.Equal("OutOfRange", Assert.Single(problem.Errors["FocusX"]));
    }

    [Fact]
    public async Task The_order_sent_is_the_order_listed()
    {
        var client = await app.SignedInClientAsync();
        var ids = new List<Guid>();
        for (var i = 0; i < 3; i++)
        {
            var created = await client.PostAsync(Base, Picture(300, 300), Cancel);
            var photo = await created.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
            Assert.NotNull(photo);
            ids.Add(photo.Id);
        }

        // Reverse the three we made; every other test's photo is untouched.
        var reversed = Enumerable.Reverse(ids).ToArray();
        var response = await client.PutAsJsonAsync($"{Base}/order", reversed, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var listed = await client.GetFromJsonAsync<List<PhotoAdminItem>>(Base, Cancel);
        Assert.NotNull(listed);
        var ours = listed.Where(p => ids.Contains(p.Id)).Select(p => p.Id).ToArray();
        Assert.Equal(reversed, ours);
    }

    [Fact]
    public async Task Only_published_pictures_reach_the_public_gallery()
    {
        var client = await app.SignedInClientAsync();
        var shownResponse = await client.PostAsync(Base, Picture(500, 400), Cancel);
        var shown = await shownResponse.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        var hiddenResponse = await client.PostAsync(Base, Picture(500, 400), Cancel);
        var hidden = await hiddenResponse.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
        Assert.NotNull(shown);
        Assert.NotNull(hidden);
        await client.PutAsJsonAsync($"{Base}/{shown.Id}", new PhotoUpdate(new Localized("Сцена", ""), 0.5, 0.5, true), Cancel);
        await client.PutAsJsonAsync($"{Base}/{hidden.Id}", new PhotoUpdate(new Localized("", ""), 0.5, 0.5, false), Cancel);

        // Anyone can read the gallery; nobody needs to sign in.
        var gallery = await app.CreateClient().GetFromJsonAsync<List<PhotoItem>>("/api/photos?lang=en", Cancel);

        Assert.NotNull(gallery);
        var item = Assert.Single(gallery, p => p.Urls == shown.Urls);
        // English left empty: the Bulgarian text stands in for it.
        Assert.Equal("Сцена", item.Alt);
        Assert.DoesNotContain(gallery, p => p.Urls == hidden.Urls);
    }

    [Fact]
    public async Task Several_pictures_are_shown_or_hidden_together()
    {
        var client = await app.SignedInClientAsync();
        var ids = new List<Guid>();
        for (var i = 0; i < 3; i++)
        {
            var created = await client.PostAsync(Base, Picture(300, 300), Cancel);
            var photo = await created.Content.ReadFromJsonAsync<PhotoAdminItem>(Cancel);
            Assert.NotNull(photo);
            ids.Add(photo.Id);
        }

        await client.PutAsJsonAsync($"{Base}/published?published=false", ids, Cancel);
        // Two of the three go back on the site; the third was not asked about.
        var response = await client.PutAsJsonAsync($"{Base}/published?published=true", ids.Take(2), Cancel);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var listed = await client.GetFromJsonAsync<List<PhotoAdminItem>>(Base, Cancel);
        Assert.NotNull(listed);
        Assert.Equal(
            [true, true, false],
            ids.Select(id => listed.Single(p => p.Id == id).IsPublished));
    }

    /// <summary>A real JPEG of the given size, drawn on the spot — no test files to keep in the repo.</summary>
    private static MultipartFormDataContent Picture(int width, int height)
    {
        using var bitmap = new SKBitmap(width, height);
        using var canvas = new SKCanvas(bitmap);
        canvas.Clear(SKColors.DarkOrange);
        using var paint = new SKPaint { Color = SKColors.Navy };
        canvas.DrawCircle(width / 2f, height / 2f, Math.Min(width, height) / 3f, paint);

        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Jpeg, 90);

        var content = new ByteArrayContent(data.ToArray());
        content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");

        return new MultipartFormDataContent { { content, "file", "picture.jpg" } };
    }
}
