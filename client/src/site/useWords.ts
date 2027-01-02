import { use, useCallback } from "react";
import type { Lang } from "../api/types";
import { say, SiteContext, type WordKey } from "./siteContext";

/** Says a text of the site by its name, in the language being read. */
export type Say = (key: WordKey) => string;

/**
 * Where every heading, button and sentence of the public site comes from, so
 * that there is none that Georgi cannot change by himself. What only a screen
 * reader says stays in the components.
 */
export function useWords(lang: Lang): Say {
  const { words } = use(SiteContext);
  return useCallback((key) => say(words, key, lang), [words, lang]);
}
