import type { Lang } from "../../api/types";
import { toParagraphs } from "../../lib/paragraphs";
import styles from "./Biography.module.css";

/** A whole biography this short is a statement, and is set like one. */
const A_STATEMENT = 160;

/**
 * The words, which light up one after another as they are scrolled past.
 *
 * Each paragraph is one piece of text in one element, not a hundred words in a
 * hundred: it can be selected, searched and read aloud like any other. The
 * light is a gradient showing through the letters. How it travels is in the
 * stylesheet, and there is no script in it.
 */
export function Biography({ text, lang }: { text: string; lang: Lang }) {
  const paragraphs = toParagraphs(text);

  if (paragraphs.length === 0) {
    return (
      <p className={styles.nothing}>
        {lang === "en" ? "Nothing written here yet." : "Тук още не е писано нищо."}
      </p>
    );
  }

  if (text.length <= A_STATEMENT) {
    return (
      <div>
        {paragraphs.map((paragraph, i) => (
          <p key={i} className={styles.statement}>
            {paragraph}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.bio}>
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          <span className={styles.lit}>{paragraph}</span>
        </p>
      ))}
    </div>
  );
}
