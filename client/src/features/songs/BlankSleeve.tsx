import type { ReactNode } from "react";
import styles from "./BlankSleeve.module.css";

/**
 * A sleeve nobody has printed on.
 *
 * It stands on the shelf while the songs are on their way, and it is where the
 * shelf says that there are none or that they could not be fetched. It has the
 * size of a real one, so nothing moves when the real ones arrive.
 */
export function BlankSleeve({ waiting = false, children }: { waiting?: boolean; children?: ReactNode }) {
  return (
    <div className={styles.place} aria-hidden={waiting || undefined}>
      <div className={styles.sleeve} data-waiting={waiting || undefined}>
        {children !== undefined && <div className={styles.print}>{children}</div>}
        <span className={styles.light} />
      </div>
    </div>
  );
}
