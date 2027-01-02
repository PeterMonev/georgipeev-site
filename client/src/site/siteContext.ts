import { createContext } from "react";
import type { Lang, SiteView } from "../api/types";
import first from "./words.json";

/** The name of a text. One that is not in words.json does not compile. */
export type WordKey = keyof typeof first;

export const FIRST_WORDS: Record<WordKey, { bg: string; en: string; optional?: boolean; paragraphs?: boolean }> = first;

/** What Georgi has changed in the admin: see Features/Site on the server. */
export const SiteContext = createContext<SiteView>({ words: {}, photos: {} });

/** For the admin, which has just changed it. */
export const SiteChangeContext = createContext<(site: SiteView) => void>(() => {});

/** The text as it stands now: his, or the one the site began with. */
export function say(words: SiteView["words"], key: WordKey, lang: Lang): string {
  const changed = words[key];
  if (changed === undefined) return FIRST_WORDS[key][lang];

  // What has no English is read in Bulgarian, here as everywhere on the site.
  return changed[lang] || changed.bg;
}
