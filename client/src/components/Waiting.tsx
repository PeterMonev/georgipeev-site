import type { CSSProperties } from "react";
import type { Lang } from "../api/types";
import { useWords } from "../site/useWords";
import styles from "./Waiting.module.css";

/** How wide each line is, in per cent: uneven, the way lines of text are. */
const LINES = [92, 78, 86, 54];

/**
 * The shape of a text that has not arrived yet.
 *
 * It waits a moment before it shows itself. Most answers are quicker than
 * that, and something that flashes up and vanishes makes a fast page feel like
 * a slow one.
 */
export function Waiting({ lang }: { lang: Lang }) {
  const t = useWords(lang);

  return (
    <div className={styles.waiting} role="status">
      <span className="unseen">{t("other.loading")}</span>
      {LINES.map((width, i) => (
        <span key={i} className={styles.line} style={{ "--w": `${width}%`, "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}
