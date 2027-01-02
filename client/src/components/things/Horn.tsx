import styles from "./Horn.module.css";
import { Thing } from "./Thing";

/** The brass horn of the town crier. What it has to say goes out towards the title. */
export function Horn() {
  return (
    <div className={styles.horn}>
      <div className={styles.sound} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <Thing name="horn" sizes="(max-width: 860px) 52vw, 680px" />
    </div>
  );
}
