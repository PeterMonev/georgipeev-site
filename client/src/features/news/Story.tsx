import { Link } from "react-router";
import type { Lang, NewsDetail } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { formatDate } from "../../lib/dates";
import { Arrow } from "../../components/Arrow";
import { NextStory } from "./NextStory";
import { toParagraphs } from "../../lib/paragraphs";
import { ShareButton } from "../../components/ShareButton";
import styles from "./Story.module.css";

/** Below this an opening letter three lines tall would have nothing to stand in. */
const LONG_ENOUGH_FOR_A_CAPITAL = 240;

export function Story({ story, lang }: { story: NewsDetail; lang: Lang }) {
  const en = lang === "en";
  const paragraphs = toParagraphs(story.body);
  const isLong = (paragraphs[0]?.length ?? 0) > LONG_ENOUGH_FOR_A_CAPITAL;

  return (
    <>
      <article className={styles.story}>
        {/* How far one has read. An ornament: the scrollbar says the same to
            everybody, so it is not announced and does without a fallback. */}
        <span className={styles.read} aria-hidden="true" />

        <header className={styles.head}>
          <Reveal className={styles.over}>
            <Link to="/news" className={styles.back}>
              <Arrow className={styles.backward} />
              {en ? "All news" : "Всички новини"}
            </Link>
          </Reveal>
          <Title className={styles.title}>{story.title}</Title>
        </header>

        <Reveal index={2} className={styles.aside}>
          <p className="kicker">
            <time dateTime={story.publishedAt}>{formatDate(story.publishedAt, lang)}</time>
          </p>
          <ShareButton title={story.title} lang={lang} />
        </Reveal>

        <div className={styles.text}>
          {story.summary !== "" && (
            <Reveal as="p" index={2} className={styles.summary}>
              {story.summary}
            </Reveal>
          )}

          {paragraphs.map((paragraph, i) => (
            <Reveal key={i} as="p" className={i === 0 && isLong ? styles.opening : undefined}>
              {paragraph}
            </Reveal>
          ))}

          {story.link !== null && (
            <Reveal className={styles.actions}>
              <a href={story.link} target="_blank" rel="noopener noreferrer" className="btn">
                {en ? "Open" : "Отвори"}
              </a>
            </Reveal>
          )}
        </div>
      </article>

      <NextStory after={story.slug} lang={lang} />
    </>
  );
}
