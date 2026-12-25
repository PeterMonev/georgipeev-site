using System.Net;
using System.Net.Http.Json;
using GeorgiPeev.Web.Features.Enquiries;
using GeorgiPeev.Web.Tests.Infrastructure;

namespace GeorgiPeev.Web.Tests.Enquiries;

[Collection(SharedApp.Name)]
public sealed class EnquiryEndpointsTests(TestApp app)
{
    private const string Public = "/api/enquiries";
    private const string Admin = "/api/admin/enquiries";

    private static CancellationToken Cancel => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Anyone_may_send_one_and_only_the_admin_may_read_it()
    {
        var stranger = app.CreateClient();
        var input = NewEnquiry() with { Name = "Мария от Бургас" };

        var sent = await stranger.PostAsJsonAsync(Public, input, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, sent.StatusCode);

        // The same stranger cannot read what was sent.
        var refused = await stranger.GetAsync(Admin, Cancel);
        Assert.Equal(HttpStatusCode.Unauthorized, refused.StatusCode);

        var client = await app.SignedInClientAsync();
        var list = await client.GetFromJsonAsync<EnquiryList>(Admin, Cancel);

        Assert.NotNull(list);
        var mine = Assert.Single(list.Enquiries, e => e.Name == "Мария от Бургас");
        Assert.Equal(input.Email, mine.Email);
        Assert.Equal(input.Message, mine.Message);
        Assert.False(mine.IsRead);
    }

    [Fact]
    public async Task A_filled_in_honeypot_is_accepted_and_thrown_away()
    {
        var stranger = app.CreateClient();
        var input = NewEnquiry() with
        {
            Name = "Робот",
            // No person can reach this field, so anything in it is a script.
            Website = "https://buy-cheap-pills.example",
        };

        var response = await stranger.PostAsJsonAsync(Public, input, Cancel);

        // Answered exactly like a real one: a bot told it failed tries again.
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var client = await app.SignedInClientAsync();
        var list = await client.GetFromJsonAsync<EnquiryList>(Admin, Cancel);
        Assert.NotNull(list);
        Assert.DoesNotContain(list.Enquiries, e => e.Name == "Робот");
    }

    [Theory]
    [InlineData("", "a@b.bg", "A message long enough to be useful.", "Name")]
    [InlineData("Иван", "not-an-email", "A message long enough to be useful.", "Email")]
    [InlineData("Иван", "a@b.bg", "Твърде кратко", "Message")]
    public async Task Bad_input_is_answered_with_a_code_per_field(
        string name, string email, string message, string field)
    {
        var stranger = app.CreateClient();
        var input = NewEnquiry() with { Name = name, Email = email, Message = message };

        var response = await stranger.PostAsJsonAsync(Public, input, Cancel);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemBody>(Cancel);
        Assert.NotNull(problem);
        Assert.Contains(field, problem.Errors.Keys);
    }

    [Fact]
    public async Task Marking_one_read_moves_it_below_the_unread_ones()
    {
        var stranger = app.CreateClient();
        await stranger.PostAsJsonAsync(Public, NewEnquiry() with { Name = "Първи" }, Cancel);
        await stranger.PostAsJsonAsync(Public, NewEnquiry() with { Name = "Втори" }, Cancel);

        var client = await app.SignedInClientAsync();
        var before = await client.GetFromJsonAsync<EnquiryList>(Admin, Cancel);
        Assert.NotNull(before);
        var newest = before.Enquiries[0];

        var marked = await client.PutAsJsonAsync(
            $"{Admin}/{newest.Id}/read?read=true", new { }, Cancel);
        Assert.Equal(HttpStatusCode.NoContent, marked.StatusCode);

        var after = await client.GetFromJsonAsync<EnquiryList>(Admin, Cancel);
        Assert.NotNull(after);
        Assert.NotEqual(newest.Id, after.Enquiries[0].Id);
        Assert.Equal(before.Unread - 1, after.Unread);
    }

    [Fact]
    public async Task A_deleted_enquiry_is_gone_and_deleting_it_twice_is_a_404()
    {
        var stranger = app.CreateClient();
        await stranger.PostAsJsonAsync(Public, NewEnquiry() with { Name = "За триене" }, Cancel);

        var client = await app.SignedInClientAsync();
        var list = await client.GetFromJsonAsync<EnquiryList>(Admin, Cancel);
        Assert.NotNull(list);
        var doomed = list.Enquiries.First(e => e.Name == "За триене");

        var first = await client.DeleteAsync($"{Admin}/{doomed.Id}", Cancel);
        Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);

        var second = await client.DeleteAsync($"{Admin}/{doomed.Id}", Cancel);
        Assert.Equal(HttpStatusCode.NotFound, second.StatusCode);
    }

    private static EnquiryInput NewEnquiry() => new(
        Name: "Иван Петров",
        Email: "ivan@example.bg",
        Phone: "+359 88 123 4567",
        EventDate: new DateTimeOffset(2027, 5, 9, 18, 0, 0, TimeSpan.FromHours(3)),
        Message: "Имаме сватба през май и търсим певец за вечерта.",
        Website: null);

    private sealed record ValidationProblemBody(Dictionary<string, string[]> Errors);
}
