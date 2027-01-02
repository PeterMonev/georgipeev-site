import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { Title } from "./Title";
import styles from "./PageHead.module.css";

/**
 * The top of a page: what it is, and in one sentence what can be done here.
 *
 * Every public page begins with this, in the same place and at the same size,
 * so that nobody has to look for where a page begins. Across from the words
 * there is room for one thing from his world: see components/things.
 */
export function PageHead({ title, lede, thing }: { title: string; lede: string; thing?: ReactNode }) {
  return (
    <header className={thing === undefined ? styles.head : `${styles.head} ${styles.withThing}`}>
      <Title>{title}</Title>
      <Reveal as="p" index={2} className={styles.lede}>
        {lede}
      </Reveal>
      {thing !== undefined && <div className={styles.thing}>{thing}</div>}
    </header>
  );
}
