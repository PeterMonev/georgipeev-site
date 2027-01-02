/**
 * An address as it is stored: null for an empty box, and with https:// in
 * front when it was copied without it. "www.eventim.bg/…" is an address to
 * everybody except a validator.
 */
export function cleanUrl(text: string): string | null {
  const url = text.trim();
  if (url === "") return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || !url.includes(".") ? url : `https://${url}`;
}

/** The server's own rule, so the answer comes before anything is sent. */
export const isUrl = (url: string | null) => url === null || /^https?:\/\/\S+$/i.test(url);

export const isSlug = (slug: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
