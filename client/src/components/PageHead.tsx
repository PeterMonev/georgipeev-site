import { Reveal } from "./Reveal";
import { Title } from "./Title";
import styles from "./PageHead.module.css";

/**
 * The top of a page: what it is, and in one sentence what can be done here.
 *
 * Every public page begins with this, in the same place and at the same size,
 * so that nobody has to look for where a page begins.
 */
export function PageHead({ title, lede }: { title: string; lede: string }) {
  return (
    <header className={styles.head}>
      <Title>{title}</Title>
      <Reveal as="p" index={2} className={styles.lede}>
        {lede}
      </Reveal>
    </header>
  );
}
