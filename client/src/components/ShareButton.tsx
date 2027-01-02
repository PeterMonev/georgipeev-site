import { useEffect, useState } from "react";
import type { Lang } from "../api/types";
import { share } from "../lib/share";

/** How long the button says what it has done before it is a button again. */
const SAID_FOR = 2600;

/**
 * The telephone's own sharing sheet where there is one, the clipboard where
 * there is not. Neither needs a button, a script or a cookie from any network.
 */
export function ShareButton({ title, lang }: { title: string; lang: Lang }) {
  const en = lang === "en";
  const [outcome, setOutcome] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (outcome === null) return;

    const timer = window.setTimeout(() => setOutcome(null), SAID_FOR);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  async function onClick() {
    const result = await share(title, window.location.href);
    setOutcome(result === "shared" ? null : result);
  }

  const words = {
    copied: en ? "Link copied" : "Копирано",
    failed: en ? "Could not copy" : "Не се копира",
  };

  return (
    <>
      <button type="button" className="btn" onClick={onClick}>
        {outcome === null ? (en ? "Share" : "Споделете") : words[outcome]}
      </button>
      {/* A button that changes its name is not announced by itself. */}
      <span role="status" className="unseen">
        {outcome === null ? "" : words[outcome]}
      </span>
    </>
  );
}
