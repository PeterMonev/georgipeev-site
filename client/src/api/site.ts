import { getJson, putJson } from "./client";
import type { Localized, SiteView } from "./types";

export function getSite(signal?: AbortSignal) {
  return getJson<SiteView>("/api/site", signal);
}

/** Only what was changed. Null puts the first text back. */
export function saveWords(words: Record<string, Localized | null>) {
  return putJson<SiteView>("/api/admin/site/words", words);
}

/** Null leaves the spot to the gallery again. */
export function placePhoto(place: string, photoId: string | null) {
  return putJson<SiteView>(`/api/admin/site/photos/${place}`, { photoId });
}
