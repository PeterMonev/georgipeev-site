using Microsoft.AspNetCore.Identity;

namespace GeorgiPeev.Web.Features.Auth;

/// <summary>
/// Creates the admin accounts listed in configuration, skipping any that
/// already exist. The passwords are used exactly once — to hash them into the
/// database — and mean nothing afterwards; changing one in configuration does
/// not change the account.
///
/// Runs on every start, in every environment: it is a no-op when nothing is
/// configured and skips accounts that already exist, so the only start that
/// does any work is the first one after an account is added. Nothing here is
/// ever committed — the values live in User Secrets locally and in the
/// hosting panel on the server.
/// </summary>
internal static class AdminSeeder
{
    public static async Task EnsureAdminsAsync(IServiceProvider services, IConfiguration configuration)
    {
        // Read each "Admins" entry by hand rather than binding to a type: it is
        // two strings, and the explicit form cannot silently fail to bind.
        var accounts = configuration.GetSection("Admins").GetChildren()
            .Select(entry => (Email: entry["Email"], Password: entry["Password"]))
            .Where(a => !string.IsNullOrWhiteSpace(a.Email) && !string.IsNullOrWhiteSpace(a.Password))
            .ToList();

        if (accounts.Count == 0)
        {
            return;
        }

        using var scope = services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        foreach (var (email, password) in accounts)
        {
            if (await users.FindByEmailAsync(email!) is not null)
            {
                continue;
            }

            var user = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
            var result = await users.CreateAsync(user, password!);

            if (!result.Succeeded)
            {
                var reasons = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new InvalidOperationException(
                    $"Could not create the admin account for {email}: {reasons}");
            }
        }
    }
}
