import type { ReactNode } from "react";
import type { Lang } from "../../api/types";
import styles from "./Notice.module.css";

/**
 * A sentence where a list or a story would have been, and a way onward.
 * heading is for when the sentence is all there is on the page.
 */
export function Notice({
  children,
  heading = false,
  actions,
}: {
  children: string;
  heading?: boolean;
  actions?: ReactNode;
}) {
  const Words = heading ? "h1" : "p";

  return (
    <div className={styles.notice}>
      <Words className={styles.words}>{children}</Words>
      {actions !== undefined && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}

/**
 * The same, for when the server did not answer. Loading the page again is what
 * anyone would try next, so it is offered instead of explained.
 */
export function Failure({ children, lang }: { children: string; lang: Lang }) {
  return (
    // role="alert" makes a screen reader announce this without being asked.
    <div role="alert">
      <Notice
        actions={
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            {lang === "en" ? "Try again" : "Опитай пак"}
          </button>
        }
      >
        {children}
      </Notice>
    </div>
  );
}
