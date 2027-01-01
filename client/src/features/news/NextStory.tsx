import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { formatDate } from "../../lib/dates";
import { Arrow } from "../../components/Arrow";
import styles from "./NextStory.module.css";
import { useNews } from "./useNews";

/**
 * Where to go after the last line: the story before this one in time. Whoever
 * has read back to the very first is offered the newest again.
 */
export function NextStory({ after, lang }: { after: string; lang: Lang }) {
  const en = lang === "en";
  const news = useNews(lang);

  // Nothing is said while this loads or if it fails: the story is there, and a
  // complaint about what might have followed it would only be in the way.
  if (news.status !== "ready" || news.stories.length < 2) return null;

  const at = news.stories.findIndex((story) => story.slug === after);
  const isOldest = at === news.stories.length - 1;
  const next = news.stories[isOldest ? 0 : at + 1];

  return (
    <nav aria-label={en ? "Keep reading" : "Продължи да четеш"}>
      <Reveal>
        <Link to={`/news/${next.slug}`} className={styles.next}>
          <span className="kicker">
            {isOldest ? (en ? "The latest" : "Най-новата") : en ? "Next story" : "Следваща новина"}
          </span>
          <strong className={styles.title}>{next.title}</strong>
          <span className={styles.foot}>
            <time dateTime={next.publishedAt}>{formatDate(next.publishedAt, lang)}</time>
            <Arrow className={styles.arrow} />
          </span>
        </Link>
      </Reveal>
    </nav>
  );
}
