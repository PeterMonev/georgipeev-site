import { Link } from "react-router";
import type { Lang, NewsListItem } from "../../api/types";
import { Arrow } from "../../components/Arrow";
import { Reveal } from "../../components/Reveal";
import { formatDate } from "../../lib/dates";
import { useWords } from "../../site/useWords";
import styles from "./Stories.module.css";

/** The stories one under another: when, what about, and the first words of it. */
export function Stories({ stories, lang }: { stories: readonly NewsListItem[]; lang: Lang }) {
  const t = useWords(lang);

  return (
    <ul className={styles.stories}>
      {stories.map((story, i) => (
        <Reveal as="li" key={story.slug} index={i}>
          <Link to={`/news/${story.slug}`} className={styles.story}>
            <time dateTime={story.publishedAt}>{formatDate(story.publishedAt, lang)}</time>
            <div>
              <h2>{story.title}</h2>
              {story.summary !== "" && <p>{story.summary}</p>}
            </div>
            <span className={styles.go}>
              {t("news.read")}
              <Arrow className={styles.arrow} />
            </span>
          </Link>
        </Reveal>
      ))}
    </ul>
  );
}
