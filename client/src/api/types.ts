/**
 * Mirrors GeorgiPeev.Web.Features.Concerts.ConcertListItem.
 * Kept in step by hand — when the C# record changes, this changes too.
 */
export type ConcertListItem = {
  slug: string;
  /**
   * ISO 8601 text, not a Date. JSON has no date type, so the server sends a
   * string and parsing stays where it is visible instead of hidden in a mapper.
   */
  startsAt: string;
  venue: string;
  city: string;
  note: string;
  ticketUrl: string | null;
};

/**
 * Mirrors GeorgiPeev.Web.Features.Concerts.ConcertDetail.
 * Same fields as the list plus description — separate here for the same reason
 * it is separate on the server: the list never carries it.
 */
export type ConcertDetail = {
  slug: string;
  startsAt: string;
  venue: string;
  city: string;
  note: string;
  description: string;
  ticketUrl: string | null;
};

export type Lang = "bg" | "en";

export type CurrentUser = {
  email: string;
};

/** Mirrors GeorgiPeev.Web.Common.Localized. */
export type Localized = {
  bg: string;
  en: string;
};

/** Mirrors GeorgiPeev.Web.Features.Concerts.ConcertAdminListItem. */
export type ConcertAdminListItem = {
  id: string;
  slug: string;
  startsAt: string;
  venue: string;
  city: string;
  ticketUrl: string | null;
  /** Something in it is written in Bulgarian and not yet in English. */
  awaitsEnglish: boolean;
  isPublished: boolean;
};

/** Mirrors GeorgiPeev.Web.Features.Concerts.ConcertAdminDetail. */
export type ConcertAdminDetail = {
  id: string;
  slug: string;
  startsAt: string;
  venue: Localized;
  city: Localized;
  note: Localized;
  description: Localized;
  ticketUrl: string | null;
  isPublished: boolean;
  /** The row version this was read at; goes back to the server on save. */
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.Concerts.ConcertInput — what the form sends. */
export type ConcertInput = {
  slug: string;
  startsAt: string;
  venue: Localized;
  city: Localized;
  note: Localized;
  description: Localized;
  ticketUrl: string | null;
  isPublished: boolean;
  /** 0 for a new concert; the loaded version for an existing one. */
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.News.NewsListItem. */
export type NewsListItem = {
  slug: string;
  publishedAt: string;
  title: string;
  summary: string;
  link: string | null;
};

/** Mirrors GeorgiPeev.Web.Features.News.NewsDetail. */
export type NewsDetail = {
  slug: string;
  publishedAt: string;
  title: string;
  summary: string;
  body: string;
  link: string | null;
};

/** Mirrors GeorgiPeev.Web.Features.News.NewsAdminListItem. */
export type NewsAdminListItem = {
  id: string;
  slug: string;
  publishedAt: string;
  title: string;
  awaitsEnglish: boolean;
  isPublished: boolean;
};

/** Mirrors GeorgiPeev.Web.Features.News.NewsAdminDetail. */
export type NewsAdminDetail = {
  id: string;
  slug: string;
  publishedAt: string;
  title: Localized;
  summary: Localized;
  body: Localized;
  link: string | null;
  isPublished: boolean;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.News.NewsInput. */
export type NewsInput = {
  slug: string;
  publishedAt: string;
  title: Localized;
  summary: Localized;
  body: Localized;
  link: string | null;
  isPublished: boolean;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.Photos.PhotoUrls — one file per variant, for srcset. */
export type PhotoUrls = {
  small: string;
  medium: string;
  large: string;
};

/** Mirrors GeorgiPeev.Web.Features.Photos.PhotoItem — the public gallery, one language. */
export type PhotoItem = {
  alt: string;
  width: number;
  height: number;
  focusX: number;
  focusY: number;
  urls: PhotoUrls;
};

/** Mirrors GeorgiPeev.Web.Features.Photos.PhotoAdminItem. */
export type PhotoAdminItem = {
  id: string;
  alt: Localized;
  width: number;
  height: number;
  /** 0..1 from the left edge: where crops are centred. */
  focusX: number;
  /** 0..1 from the top edge. */
  focusY: number;
  sortOrder: number;
  isPublished: boolean;
  urls: PhotoUrls;
};

/** Mirrors GeorgiPeev.Web.Features.Photos.PhotoUpdate. */
export type PhotoUpdate = {
  alt: Localized;
  focusX: number;
  focusY: number;
  isPublished: boolean;
};

/** Mirrors GeorgiPeev.Web.Features.About.ProfileLink. */
export type ProfileLink = {
  /** Which service: "spotify", "appleMusic", "youTube", "instagram", "facebook". */
  kind: string;
  url: string;
};

/** Mirrors GeorgiPeev.Web.Features.About.AboutView — the public page, one language. */
export type AboutView = {
  bio: string;
  links: ProfileLink[];
};

/** Mirrors GeorgiPeev.Web.Features.About.AboutAdminDetail. */
export type AboutAdminDetail = {
  bio: Localized;
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  youTubeUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.About.AboutInput — what the form sends. */
export type AboutInput = {
  bio: Localized;
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  youTubeUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.Enquiries.EnquiryInput — what the form sends. */
export type EnquiryInput = {
  name: string;
  email: string;
  phone: string | null;
  /** ISO 8601, or nothing: most people ask before the date is settled. */
  eventDate: string | null;
  message: string;
  /** The honeypot. Always empty when a person fills the form in. */
  website: string | null;
};

/** Mirrors GeorgiPeev.Web.Features.Enquiries.EnquiryItem. */
export type EnquiryItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  eventDate: string | null;
  message: string;
  isRead: boolean;
  createdUtc: string;
};

/** Mirrors GeorgiPeev.Web.Features.Enquiries.EnquiryList. */
export type EnquiryList = {
  enquiries: EnquiryItem[];
  unread: number;
};

/** Mirrors GeorgiPeev.Web.Features.Enquiries.UnreadEnquiries. */
export type UnreadEnquiries = {
  unread: number;
};

/** Mirrors GeorgiPeev.Web.Features.Songs.SongItem. */
export type SongItem = {
  title: string;
  /** The video id, not an address: the page builds both the still and the embed from it. */
  youTubeId: string;
  spotifyUrl: string | null;
  year: number | null;
};

/** Mirrors GeorgiPeev.Web.Features.Songs.SongAdminListItem. */
export type SongAdminListItem = {
  id: string;
  title: string;
  youTubeId: string;
  year: number | null;
  sortOrder: number;
  awaitsEnglish: boolean;
  isPublished: boolean;
};

/** Mirrors GeorgiPeev.Web.Features.Songs.SongAdminDetail. */
export type SongAdminDetail = {
  id: string;
  title: Localized;
  youTubeId: string;
  spotifyUrl: string | null;
  year: number | null;
  sortOrder: number;
  isPublished: boolean;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.Songs.SongInput. */
export type SongInput = {
  title: Localized;
  /** A YouTube address or a bare id; the server keeps only the id. */
  youTube: string;
  spotifyUrl: string | null;
  year: number | null;
  isPublished: boolean;
  version: number;
};

/** Mirrors GeorgiPeev.Web.Features.Overview.NextConcert. */
export type NextConcert = {
  id: string;
  slug: string;
  startsAt: string;
  venue: string;
  city: string;
  ticketUrl: string | null;
};

/** Mirrors GeorgiPeev.Web.Features.Overview.Tally. */
export type Tally = {
  published: number;
  drafts: number;
  /** On the site, and still without its English text (a picture: without a description). */
  unfinished: number;
};

/** Mirrors GeorgiPeev.Web.Features.Overview.AdminOverview — the admin's first page. */
export type AdminOverview = {
  nextConcert: NextConcert | null;
  upcomingConcerts: number;
  concerts: Tally;
  news: Tally;
  songs: Tally;
  photos: Tally;
  unreadEnquiries: number;
  newestEnquiry: EnquiryItem | null;
  profile: { hasBio: boolean; hasEnglishBio: boolean; links: number };
};

/** Mirrors GeorgiPeev.Web.Features.Site.PlacedPhoto. */
export type PlacedPhoto = Omit<PhotoAdminItem, "sortOrder" | "isPublished">;

/** Mirrors GeorgiPeev.Web.Features.Site.SiteView — only what differs from the first texts. */
export type SiteView = {
  words: Partial<Record<string, Localized>>;
  photos: Partial<Record<string, PlacedPhoto>>;
};
