import { useCallback, useState } from "react";
import type { Lang } from "../api/types";

const KEY = "gp.lang";

/**
 * The language of the site, remembered in this browser.
 *
 * Bulgarian until somebody says otherwise: that is who the site is for, and
 * what the server writes into the HTML it sends. Guessing from the browser
 * would show English to every Bulgarian with an English telephone.
 */
export function useLanguage(): [Lang, (lang: Lang) => void] {
  // Passed as a function, so the storage is read once and not on every render.
  const [lang, setLang] = useState<Lang>(read);

  const choose = useCallback((next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be switched off in the browser. The switch still works;
      // it is only forgotten on the next visit.
    }
  }, []);

  return [lang, choose];
}

/** Anything but a clear "en" is Bulgarian, whatever ended up in the storage. */
function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "bg";
  } catch {
    return "bg";
  }
}
