using GeorgiPeev.Web.Data;
using Microsoft.EntityFrameworkCore;

namespace GeorgiPeev.Web.Features.Enquiries;

/// <summary>
/// Deletes the enquiries nobody needs any more: once when the server starts and
/// once a day after that.
///
/// The privacy page promises it, and a promise somebody has to remember to keep
/// by hand is one that gets broken.
/// </summary>
internal sealed partial class EnquiryRetention(
    IServiceScopeFactory scopes,
    TimeProvider clock,
    ILogger<EnquiryRetention> logger) : BackgroundService
{
    /// <summary>
    /// A constant and not a setting, because the page says it out loud: the same
    /// number is written in PrivacyPage.tsx, and the two change together.
    /// </summary>
    internal const int Months = 12;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var day = new PeriodicTimer(TimeSpan.FromDays(1), clock);

        do
        {
            try
            {
                await DeleteOldAsync(stoppingToken);
            }
            catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
            {
                // An exception that leaves this method takes the whole site down
                // with it. A database that is asleep is worth a line in the log
                // and another try tomorrow, not that.
                LogFailed(exception);
            }
        }
        while (await day.WaitForNextTickAsync(stoppingToken));
    }

    private async Task DeleteOldAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var limit = clock.GetUtcNow().AddMonths(-Months);

        // Counted from the event when there is one. Weddings are booked more
        // than a year ahead, and the enquiry has to outlive the wedding.
        var deleted = await db.Enquiries
            .Where(e => e.CreatedUtc < limit && (e.EventDate == null || e.EventDate < limit))
            .ExecuteDeleteAsync(cancellationToken);

        if (deleted > 0)
        {
            LogDeleted(deleted, Months);
        }
    }

    [LoggerMessage(LogLevel.Information, "Deleted {Count} enquiries older than {Months} months.")]
    private partial void LogDeleted(int count, int months);

    [LoggerMessage(LogLevel.Error, "Could not delete the old enquiries. Trying again in a day.")]
    private partial void LogFailed(Exception exception);
}
