import { getJson } from "./client";
import type { AboutView, Lang } from "./types";

export function getAbout(lang: Lang, signal?: AbortSignal) {
  return getJson<AboutView>(`/api/about?lang=${lang}`, signal);
}
