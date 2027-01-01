import { Link } from "react-router";
import type { Lang, NewsListItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { Arrow } from "../../components/Arrow";
import { dateParts } from "./dateParts";
import styles from "./LeadStory.module.css";

/** The newest story, set the way a paper sets the one it is bought for. */
export function LeadStory({ story, lang }: { story: NewsListItem; lang: Lang }) {
  const when = dateParts(story.publishedAt, lang);

  return (
    <Link to={`/news/${story.slug}`} className={styles.lead}>
      <Reveal>
        <time dateTime={story.publishedAt} className={styles.when}>
          <span className={styles.day}>{when.day}</span>{" "}
          <span className={styles.month}>
            {when.month} {when.year}
          </span>
        </time>
      </Reveal>

      <div>
        <Title as="h2" className={styles.title}>
          {story.title}
        </Title>
        {story.summary !== "" && (
          <Reveal as="p" index={2} className={styles.summary}>
            {story.summary}
          </Reveal>
        )}
        <Reveal as="span" index={3} className={styles.go}>
          {lang === "en" ? "Read" : "Прочети"}
          <Arrow className={styles.arrow} />
        </Reveal>
      </div>
    </Link>
  );
}
