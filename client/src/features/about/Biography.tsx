import { Reveal } from "../../components/Reveal";
import type { Block, Chapter } from "../../lib/biography";
import styles from "./Biography.module.css";

/** Small things left lying on the page, one beside each chapter: see art/things.py. */
const LEFT_BEHIND = ["fork", "picks", "baton", "pen"] as const;

/** His story in chapters: what each is about on the left, and what is told on the right. */
export function Biography({ chapters }: { chapters: Chapter[] }) {
  return (
    <div className={styles.story}>
      {chapters.map((chapter, i) => (
        <section key={i} className={styles.chapter}>
          {chapter.heading !== null && (
            <Reveal className={styles.heading}>
              <h2>{chapter.heading}</h2>
              {i < LEFT_BEHIND.length && (
                <img
                  src={`/art/things/${LEFT_BEHIND[i]}.webp`}
                  alt=""
                  width={640}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  data-thing={LEFT_BEHIND[i]}
                />
              )}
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
