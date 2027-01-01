import type { Lang } from "../../../api/types";
import styles from "./Switch.module.css";

/**
 * On the site, or only here. It acts at once in a list and together with the
 * rest of the form in an editor; what it says is the same in both.
 */
export function Switch({
  lang,
  isOn,
  onChange,
  what,
  isBusy = false,
}: {
  lang: Lang;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** What is being switched, for somebody who hears the page: "Пловдив, Античен театър". */
  what?: string;
  isBusy?: boolean;
}) {
  const en = lang === "en";
  const shown = en ? "On the site" : "На сайта";
  const draft = en ? "Draft" : "Чернова";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={what === undefined ? shown : `${shown}: ${what}`}
      aria-busy={isBusy}
      className={styles.switch}
      onClick={() => {
        if (!isBusy) onChange(!isOn);
      }}
    >
      <span className={styles.track} aria-hidden="true" />
      {/* Both words are always there, one over the other, so the row does not
          shift when the shorter one takes the place of the longer. */}
      <span className={styles.words} aria-hidden="true">
        <span data-shown={isOn}>{shown}</span>
        <span data-shown={!isOn}>{draft}</span>
      </span>
    </button>
  );
}
