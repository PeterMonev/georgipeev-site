import { getJson } from "./client";
import type { Lang, SongItem } from "./types";

export function getSongs(lang: Lang, signal?: AbortSignal) {
  return getJson<SongItem[]>(`/api/songs?lang=${lang}`, signal);
}
