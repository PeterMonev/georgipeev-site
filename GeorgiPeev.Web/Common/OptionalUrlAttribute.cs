using System.ComponentModel.DataAnnotations;

namespace GeorgiPeev.Web.Common;

/// <summary>
/// A web address, or nothing at all.
///
/// <see cref="UrlAttribute"/> alone cannot say that: it refuses an empty
/// string as firmly as it refuses nonsense, so clearing a field that was once
/// filled in comes back as "InvalidUrl". The form here already sends nothing
/// for an empty box, but a rule that only holds while every client remembers
/// to normalise its input is not a rule. Blank means cleared; anything else
/// has to be a real address.
/// </summary>
[AttributeUsage(
    AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter,
    AllowMultiple = false)]
public sealed class OptionalUrlAttribute() : ValidationAttribute("InvalidUrl")
{
    private static readonly UrlAttribute RealUrl = new();

    public override bool IsValid(object? value) =>
        value is not string text || string.IsNullOrWhiteSpace(text) || RealUrl.IsValid(text);
}
