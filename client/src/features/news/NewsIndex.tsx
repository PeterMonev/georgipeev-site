import { Link } from "react-router";
import type { Lang, NewsListItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { formatDate } from "../../lib/dates";
import { Arrow } from "../../components/Arrow";
import { dateParts } from "./dateParts";
import styles from "./NewsIndex.module.css";

/** Everything older, by year, with the year standing beside its own stories. */
export function NewsIndex({ stories, lang }: { stories: NewsListItem[]; lang: Lang }) {
  return (
    <div className={styles.index}>
      {byYear(stories, lang).map(([year, ofYear]) => (
        <section key={year} className={styles.year} aria-labelledby={`year-${year}`}>
          <h2 id={`year-${year}`} className={styles.number}>
            {year}
          </h2>

          <ul className={styles.list}>
            {ofYear.map((story, i) => (
              <Row key={story.slug} story={story} lang={lang} index={i} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ story, lang, index }: { story: NewsListItem; lang: Lang; index: number }) {
  const when = dateParts(story.publishedAt, lang);

  return (
    <Reveal as="li" index={index}>
      <Link to={`/news/${story.slug}`} className={styles.row}>
        {/* Read out whole: "20" and "December" a line apart are not a date. */}
        <time dateTime={story.publishedAt} className={styles.when}>
          <span className="unseen">{formatDate(story.publishedAt, lang)}</span>
          <span className={styles.day} aria-hidden="true">
            {when.day}
          </span>
          <span className={styles.month} aria-hidden="true">
            {when.month}
          </span>
        </time>
        <div className={styles.words}>
          <h3 className={styles.title}>{story.title}</h3>
          {story.summary !== "" && <p className={styles.summary}>{story.summary}</p>}
        </div>
        <Arrow className={styles.arrow} />
      </Link>
    </Reveal>
  );
}

/** The server sends them newest first, so the years come out in order too. */
function byYear(stories: NewsListItem[], lang: Lang): [string, NewsListItem[]][] {
  const years = new Map<string, NewsListItem[]>();

  for (const story of stories) {
    const { year } = dateParts(story.publishedAt, lang);
    years.set(year, [...(years.get(year) ?? []), story]);
  }

  return [...years];
}
