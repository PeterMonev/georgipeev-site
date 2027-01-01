import type { CSSProperties } from "react";
import { useSeen } from "../lib/useSeen";
import styles from "./Title.module.css";

/**
 * A heading whose letters come up from behind the line they stand on.
 *
 * The words stay whole: each is a box of its own, so a line can only break
 * between words, and a screen reader is given the text once, unbroken, while
 * the loose letters are hidden from it.
 */
export function Title({
  children,
  as: Tag = "h1",
  className,
}: {
  children: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const ref = useSeen<HTMLHeadingElement>();
  const words = children.split(" ");

  return (
    <Tag ref={ref} className={`${styles.title} ${className ?? ""}`}>
      <span className="unseen">{children}</span>
      <span aria-hidden="true">
        {words.map((word, w) => {
          // Counted across the whole heading, so the movement runs through it
          // from the first letter to the last without starting over.
          const before = words.slice(0, w).join("").length;

          return (
            <span key={w}>
              <span className={styles.word}>
                {Array.from(word).map((letter, l) => (
                  <span key={l} className={styles.letter} style={{ "--l": Math.min(before + l, 22) } as CSSProperties}>
                    {letter}
                  </span>
                ))}
              </span>{" "}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
