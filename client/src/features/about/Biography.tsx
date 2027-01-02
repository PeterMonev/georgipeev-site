import { Reveal } from "../../components/Reveal";
import type { Block, Chapter } from "../../lib/biography";
import styles from "./Biography.module.css";

/** His story in chapters: what each is about on the left, and what is told on the right. */
export function Biography({ chapters }: { chapters: Chapter[] }) {
  return (
    <div className={styles.story}>
      {chapters.map((chapter, i) => (
        <section key={i} className={styles.chapter}>
          {chapter.heading !== null && (
            <Reveal>
              <h2>{chapter.heading}</h2>
            </Reveal>
          )}
          <Reveal index={1} className={styles.told}>
            {chapter.blocks.map((block, b) => (
              <Told key={b} block={block} />
            ))}
          </Reveal>
        </section>
      ))}
    </div>
  );
}

function Told({ block }: { block: Block }) {
  if (block.kind === "words") return <p>{block.text}</p>;

  return (
    <ol className={styles.years}>
      {block.years.map((year) => (
        <li key={year.when}>
          <span>{year.when}</span>
          <p>{year.what}</p>
        </li>
      ))}
    </ol>
  );
}
