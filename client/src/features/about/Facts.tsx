import type { Fact } from "../../lib/biography";
import styles from "./Facts.module.css";

/** The short answers, side by side: where from, what voice, since when. */
export function Facts({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null;

  return (
    <dl className={styles.facts}>
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
