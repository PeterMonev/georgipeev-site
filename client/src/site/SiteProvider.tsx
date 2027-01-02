import { useEffect, useState, type ReactNode } from "react";
import { getSite } from "../api/site";
import type { SiteView } from "../api/types";
import { SiteChangeContext, SiteContext } from "./siteContext";

/**
 * What the server has put into the page beside the title: see SeoHtml. Coming
 * with the page and not after it, it is there before the first word is drawn.
 */
function readPage(): SiteView | null {
  const written = document.getElementById("site")?.textContent;
  return written ? (JSON.parse(written) as SiteView) : null;
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState(readPage);
  const isMissing = site === null;

  useEffect(() => {
    // Only while developing: the page then comes from Vite, with nothing in it.
    if (!isMissing) return;
    const controller = new AbortController();
    getSite(controller.signal).then(setSite).catch(() => {});
    return () => controller.abort();
  }, [isMissing]);

  return (
    <SiteChangeContext value={setSite}>
      <SiteContext value={site ?? { words: {}, photos: {} }}>{children}</SiteContext>
    </SiteChangeContext>
  );
}
