import { useCallback, useEffect, useState, type ReactNode } from "react";
import { getAbout } from "../../api/about";
import type { Lang } from "../../api/types";
import { AboutContext, AboutRefreshContext, type AboutState } from "./aboutContext";

/** An answer, together with the language it was an answer to. */
type Answer = { lang: Lang; state: AboutState };

export function AboutProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [asked, setAsked] = useState(0);
  const refresh = useCallback(() => setAsked((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    getAbout(lang, controller.signal)
      .then((about) => setAnswer({ lang, state: { status: "ready", about } }))
      .catch(() => {
        if (controller.signal.aborted) return;
        // Nothing here is load-bearing: without it the footer shows no links
        // and the about page says so. There is nothing to report to a visitor.
        // And what is already shown is better than that.
        setAnswer((previous) => (previous?.state.status === "ready" ? previous : { lang, state: { status: "error" } }));
      });

    return () => controller.abort();
  }, [lang, asked]);

  // Worked out, not stored. While the other language is on its way the last one
  // stays, so that the page does not shrink and grow back under the reader.
  const isStale = answer !== null && answer.lang !== lang && answer.state.status !== "ready";
  const state: AboutState = answer === null || isStale ? { status: "loading" } : answer.state;

  return (
    <AboutRefreshContext value={refresh}>
      <AboutContext value={state}>{children}</AboutContext>
    </AboutRefreshContext>
  );
}
