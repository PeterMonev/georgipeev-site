import type { Lang } from "../../api/types";
import styles from "./Waiting.module.css";

/**
 * Where a ticket will lie in a moment: its outline, drawn in light.
 *
 * As tall as the ticket that takes its place, so that nothing below jumps when
 * it does; and not there at all for the first half second, because the dates
 * usually come sooner and a flash of outline would only be noise.
 */
export function TicketOutline({ lang }: { lang: Lang }) {
  return (
    <div className={styles.frame}>
      <p role="status" className="unseen">
        {lang === "en" ? "Loading…" : "Зарежда се…"}
      </p>
      <div className={styles.outline} aria-hidden="true">
        <span />
      </div>
    </div>
  );
}

/** The dates did not come: what happened, in large type, and a way out of it. */
export function Trouble({ what, lang }: { what: string; lang: Lang }) {
  const en = lang === "en";

  return (
    <div className={styles.trouble}>
      {/* role="alert" makes screen readers announce this without being asked. */}
      <div role="alert">
        <p className={styles.what}>{what}</p>
        <p className={styles.why}>
          {en
            ? "This happens when the connection drops. Everything is still here."
            : "Случва се, когато връзката прекъсне. Нищо не е изчезнало."}
        </p>
      </div>
      {/* The whole page again and not only the request: whatever else did not
          arrive comes with it. */}
      <button type="button" className="btn" onClick={() => window.location.reload()}>
        {en ? "Try again" : "Опитайте пак"}
      </button>
    </div>
  );
}
