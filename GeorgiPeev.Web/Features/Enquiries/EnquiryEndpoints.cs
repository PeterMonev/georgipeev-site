using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GeorgiPeev.Web.Features.Enquiries;

internal static class EnquiryEndpoints
{
    /// <summary>
    /// The name of the rate-limiting policy, set up in Program.cs. A form open
    /// to the whole internet is the one endpoint on this site that strangers
    /// can write to, so it is also the one that needs a ceiling.
    /// </summary>
    internal const string RateLimit = "enquiries";

    internal static IEndpointRouteBuilder MapEnquiryEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapPost("/api/enquiries", SendAsync)
            .WithTags("Enquiries")
            .WithName("SendEnquiry")
            .WithSummary("Ask Georgi to sing somewhere.")
            .RequireRateLimiting(RateLimit);

        return routes;
    }

    private static async Task<Results<NoContent, ValidationProblem>> SendAsync(
        EnquiryInput input,
        AppDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        // The honeypot was filled in, so this is a script. It is answered
        // exactly as a real enquiry would be: a bot told it failed tries
        // again, differently, while one told it succeeded goes away.
        if (!string.IsNullOrWhiteSpace(input.Website))
        {
            return TypedResults.NoContent();
        }

        db.Enquiries.Add(new Enquiry
        {
            Name = input.Name.Trim(),
            Email = input.Email.Trim(),
            Phone = string.IsNullOrWhiteSpace(input.Phone) ? null : input.Phone.Trim(),
            EventDate = input.EventDate?.ToUniversalTime(),
            Message = input.Message.Trim(),
            CreatedUtc = clock.GetUtcNow(),
        });

        await db.SaveChangesAsync(cancellationToken);

        // Nothing to hand back: the sender gets a thank-you from the page, and
        // an enquiry has no address of its own that anyone may read.
        return TypedResults.NoContent();
    }
}
