using GeorgiPeev.Web.Common;

namespace GeorgiPeev.Web.Features.Songs;

/// <summary>One song on the public page, in one language.</summary>
public sealed record SongItem(
    string Title,
    string YouTubeId,
    string? SpotifyUrl,
    int? Year);

/// <summary>One row in the admin list.</summary>
public sealed record SongAdminListItem(
    Guid Id,
    string Title,
    string YouTubeId,
    int? Year,
    int SortOrder,
    bool AwaitsEnglish,
    bool IsPublished);

/// <summary>Everything the edit form needs, both languages, plus the row version.</summary>
public sealed record SongAdminDetail(
    Guid Id,
    Localized Title,
    string YouTubeId,
    string? SpotifyUrl,
    int? Year,
    int SortOrder,
    bool IsPublished,
    uint Version);
