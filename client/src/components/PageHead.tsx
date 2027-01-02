import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { Title } from "./Title";
import styles from "./PageHead.module.css";

/**
 * The top of a page: what it is, in letters large enough to be a picture.
 *
 * Every public page begins with this and with nothing else, so that moving
 * between them feels like turning pages of one programme.
 */
export function PageHead({
  kicker,
  title,
  lede,
  aside,
}: {
  kicker: string;
  title: string;
  lede?: string;
  /** Something small across from the kicker: a count, a year. */
  aside?: ReactNode;
}) {
  return (
    <header className={styles.head}>
      <Reveal className={styles.over}>
        <p className="kicker">{kicker}</p>
        {aside !== undefined && <p className="kicker">{aside}</p>}
      </Reveal>
      <Title className={styles.title}>{title}</Title>
      {lede !== undefined && (
        <Reveal as="p" index={2} className={styles.lede}>
          {lede}
        </Reveal>
      )}
      <Reveal how="line" index={3} className={styles.line} />
    </header>
  );
}
