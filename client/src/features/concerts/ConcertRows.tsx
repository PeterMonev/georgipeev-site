import { Link } from "react-router";
import type { ConcertListItem, Lang } from "../../api/types";
import { Arrow } from "../../components/Arrow";
import { Reveal } from "../../components/Reveal";
import styles from "./ConcertRows.module.css";
import { useWords } from "../../site/useWords";
import { whenOf } from "./when";

/** Dates one under another, each in the same three columns: when, where, and the way in. */
export function ConcertRows({
  concerts,
  lang,
  heading: Venue = "h2",
}: {
  concerts: readonly ConcertListItem[];
  lang: Lang;
  heading?: "h2" | "h3";
}) {
  const t = useWords(lang);

  return (
    <ul className={styles.rows}>
      {concerts.map((concert, index) => {
        const when = whenOf(concert.startsAt, lang);

        return (
          <Reveal as="li" key={concert.slug} index={index}>
            <Link to={`/concerts/${concert.slug}`} className={styles.row}>
              <time dateTime={concert.startsAt} className={styles.when}>
                <span className={styles.day}>
                  {when.day} {when.month} {when.year}
                </span>
                <span className={styles.small}>
                  {when.weekday}, {when.time}
                </span>
              </time>

              <div>
                <Venue className={styles.venue}>{concert.venue}</Venue>
                <p className={styles.small}>
                  {concert.city}
                  {concert.note && <> · {concert.note}</>}
                </p>
              </div>

              <span className={styles.go}>
                {concert.ticketUrl ? t("concerts.tickets") : t("concerts.more")}
                <Arrow className={styles.arrow} />
              </span>
            </Link>
          </Reveal>
        );
      })}
    </ul>
  );
}
