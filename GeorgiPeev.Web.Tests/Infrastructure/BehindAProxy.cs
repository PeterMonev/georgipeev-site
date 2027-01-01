using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace GeorgiPeev.Web.Tests.Infrastructure;

/// <summary>
/// Makes every request arrive from another machine, the way it does on a
/// server. The in-memory one has no connection and so no address at all, and
/// the forwarded headers are only ever refused on account of the address they
/// came from: without this, a test of them passes whatever the settings are.
/// </summary>
internal sealed class BehindAProxy : IStartupFilter
{
    private static readonly IPAddress Proxy = IPAddress.Parse("10.20.30.40");

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use((context, following) =>
        {
            context.Connection.RemoteIpAddress = Proxy;
            return following(context);
        });

        next(app);
    };
}
