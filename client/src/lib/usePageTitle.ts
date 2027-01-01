import { useEffect } from "react";

/** What every tab is called after the page's own name. */
const SITE = { bg: "Георги Пеев", en: "Georgi Peev" } as const;

/**
 * Names the browser tab after the page being looked at.
 *
 * The server writes the right title into the HTML it serves, which is what a
 * crawler and a shared link see. From then on the site moves between pages
 * without reloading, and nothing touches the title again — so every tab and
 * every bookmark ends up called whatever the first page was. This puts that
 * right on the client side, where the language is also known.
 *
 * Pass null while a page is still loading: the title then stays as it is
 * rather than flashing the site name and changing again a moment later. Pass
 * an empty string for the page that is the site itself.
 */
export function usePageTitle(page: string | null, lang: "bg" | "en") {
  useEffect(() => {
    if (page === null) return;

    document.title = page === "" ? SITE[lang] : `${page} — ${SITE[lang]}`;
  }, [page, lang]);
}
