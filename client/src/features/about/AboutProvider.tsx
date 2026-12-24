import { useEffect, useState, type ReactNode } from "react";
import { getAbout } from "../../api/about";
import type { Lang } from "../../api/types";
import { AboutContext, type AboutState } from "./aboutContext";

/** An answer, together with the language it was an answer to. */
type Answer = { lang: Lang; state: AboutState };

export function AboutProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getAbout(lang, controller.signal)
      .then((about) => setAnswer({ lang, state: { status: "ready", about } }))
      .catch(() => {
        if (controller.signal.aborted) return;
        // Nothing here is load-bearing: without it the footer shows no links
        // and the about page says so. There is nothing to report to a visitor.
        setAnswer({ lang, state: { status: "error" } });
      });

    return () => controller.abort();
  }, [lang]);

  // Worked out, not stored: "no answer yet for the language being asked about".
  const state: AboutState =
    answer === null || answer.lang !== lang ? { status: "loading" } : answer.state;

  return <AboutContext value={state}>{children}</AboutContext>;
}
