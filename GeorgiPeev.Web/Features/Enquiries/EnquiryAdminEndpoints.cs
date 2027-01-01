using GeorgiPeev.Web.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Enquiries;

internal static class EnquiryAdminEndpoints
{
    internal static IEndpointRouteBuilder MapEnquiryAdminEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/enquiries")
            .WithTags("Enquiries (admin)")
            .RequireAuthorization();

        group.MapGet("/", ListAsync).WithName("ListEnquiries");
        group.MapGet("/unread", CountUnreadAsync).WithName("CountUnreadEnquiries");
        group.MapPut("/{id:guid}/read", MarkReadAsync).WithName("MarkEnquiryRead");
        group.MapDelete("/{id:guid}", DeleteAsync).WithName("DeleteEnquiry");

        return routes;
    }

    private static async Task<Ok<EnquiryList>> ListAsync(
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var enquiries = await db.Enquiries
            .AsNoTracking()
            // Unread first, newest first within each: what has not been
            // answered is what matters, and an old unanswered one most of all.
            .OrderBy(e => e.IsRead)
            .ThenByDescending(e => e.CreatedUtc)
            .Select(e => new EnquiryItem(
                e.Id, e.Name, e.Email, e.Phone, e.EventDate, e.Message, e.IsRead, e.CreatedUtc))
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(new EnquiryList(enquiries, enquiries.Count(e => !e.IsRead)));
    }

    // A question of its own rather than the length of the list: the page that
    // asks wants a number, and the list is everybody's name and telephone.
    private static async Task<Ok<UnreadEnquiries>> CountUnreadAsync(
        AppDbContext db,
        CancellationToken cancellationToken) =>
        TypedResults.Ok(new UnreadEnquiries(
            await db.Enquiries.CountAsync(e => !e.IsRead, cancellationToken)));

    private static async Task<Results<NoContent, NotFound>> MarkReadAsync(
        Guid id,
        bool read,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        // One statement, no round trip to read the row first. There is nothing
        // to lose a race over: the last person to click decides.
        var changed = await db.Enquiries
            .Where(e => e.Id == id)
            .ExecuteUpdateAsync(e => e.SetProperty(x => x.IsRead, read), cancellationToken);

        return changed == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Guid id,
        AppDbContext db,
        CancellationToken cancellationToken)
    {
        var deleted = await db.Enquiries
            .Where(e => e.Id == id)
            .ExecuteDeleteAsync(cancellationToken);

        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }
}
