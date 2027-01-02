import type { ConcertDetail, Lang } from "../../api/types";
import { ShareButton } from "../../components/ShareButton";
import styles from "./ConcertActions.module.css";

/**
 * What one can do about a concert: get in, remember it, find it, tell somebody.
 *
 * Tickets and the calendar make sense only for a concert that is still to come.
 * The place and the address of the page outlive the evening.
 */
export function ConcertActions({ concert, over, lang }: { concert: ConcertDetail; over: boolean; lang: Lang }) {
  const en = lang === "en";

  // A plain link that opens a search for the place: no map on the page, and so
  // nothing that reports to anybody that this page was read.
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${concert.venue}, ${concert.city}`)}`;

  return (
    <div className={styles.actions}>
      {over && <p className={styles.over}>{en ? "This concert has been." : "Този концерт вече е бил."}</p>}

      {!over && concert.ticketUrl && (
        <a href={concert.ticketUrl} target="_blank" rel="noopener noreferrer" className={`btn btn-main ${styles.main}`}>
          {en ? "Tickets" : "Билети"}
          {/* It leaves the site; saying so is kinder than letting a new tab
              appear without warning. */}
          <span className={styles.away} aria-hidden="true">↗</span>
        </a>
      )}

      {!over && (
        // A date on a page has to be copied into a telephone by hand, which is
        // where most people give up.
        <a
          href={`/api/concerts/${encodeURIComponent(concert.slug)}/calendar.ics?lang=${lang}`}
          className="btn"
          download={`${concert.slug}.ics`}
        >
          {en ? "Add to calendar" : "В календара"}
        </a>
      )}

      <a href={map} target="_blank" rel="noopener noreferrer" className="btn">
        {en ? "Find the place" : "Как се стига"}
        <span className={styles.away} aria-hidden="true">↗</span>
      </a>

      <ShareButton title={`${concert.venue}, ${concert.city}`} lang={lang} />
    </div>
  );
}
