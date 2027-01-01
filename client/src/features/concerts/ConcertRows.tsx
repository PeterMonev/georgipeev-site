import { Link } from "react-router";
import type { ConcertListItem, Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import styles from "./ConcertRows.module.css";
import { byMonth, whenOf } from "./when";

/**
 * Dates as the back of a tour shirt has them: month by month, the day so large
 * that the list can be read from across the room.
 */
export function ConcertRows({ concerts, lang, heading = "h2" }: { concerts: ConcertListItem[]; lang: Lang; heading?: "h2" | "h3" }) {
  const Month = heading;
  const Venue = heading === "h2" ? "h3" : "h4";

  return (
    <div className={styles.months}>
      {byMonth(concerts).map((month) => {
        const { month: name, year } = whenOf(month.concerts[0].startsAt, lang);

        return (
          <section key={month.key} className={styles.month}>
            <Reveal className={styles.side}>
              <Month className={styles.name}>
                {name} <span>{year}</span>
              </Month>
            </Reveal>

            <ul className={styles.list}>
              {month.concerts.map((concert, index) => (
                <li key={concert.slug}>
                  <Reveal how="line" index={index} className={styles.line} />
                  <Reveal index={index}>
                    <Row concert={concert} lang={lang} Venue={Venue} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Row({ concert, lang, Venue }: { concert: ConcertListItem; lang: Lang; Venue: "h3" | "h4" }) {
  const when = whenOf(concert.startsAt, lang);

  return (
    <Link to={`/concerts/${concert.slug}`} className={styles.row}>
      <time dateTime={concert.startsAt} className={styles.when}>
        <span className={styles.day}>{when.day}</span>
        {/* Said, because the month is in the heading and a list of links is
            often read without its headings. */}
        <span className="unseen"> {when.month}, </span>
        <span className={styles.hour}>
          {when.weekday}
          <span>{when.time}</span>
        </span>
      </time>

      <div className={styles.where}>
        <Venue className={styles.venue}>{concert.venue}</Venue>
        <p>
          {concert.city}
          {concert.note && <> · {concert.note}</>}
        </p>
      </div>

      <span className={styles.go} aria-hidden="true">
        {concert.ticketUrl && <span>{lang === "en" ? "Tickets" : "Билети"}</span>}
        <span className={styles.arrow}>→</span>
      </span>
    </Link>
  );
}
