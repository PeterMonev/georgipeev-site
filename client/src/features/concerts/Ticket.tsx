import { useState, type CSSProperties } from "react";
import type { ConcertListItem, Lang } from "../../api/types";
import styles from "./Ticket.module.css";
import { TicketCard } from "./TicketCard";
import { countdown, whenOf } from "./when";

/**
 * One concert, printed on a ticket.
 *
 * The large piece opens the concert's page. The stub is the way in: it leads
 * to the tickets when they are on sale somewhere, and to the same page when
 * they are not. The label of the record on it counts the days.
 */
export function Ticket({
  concert,
  lang,
  heading: Heading = "h2",
  shape,
}: {
  concert: ConcertListItem;
  lang: Lang;
  heading?: "h2" | "h3";
  /** As in TicketCard: lying when there is room, or always standing. */
  shape?: "auto" | "tall";
}) {
  const en = lang === "en";
  // Read once: a rendering has to come out the same every time it is run.
  const [now] = useState(() => Date.now());

  const when = whenOf(concert.startsAt, lang);
  const left = countdown(concert.startsAt, now, lang);
  const page = `/concerts/${concert.slug}`;

  return (
    <article>
      <TicketCard
        shape={shape}
        body={{
          to: page,
          print: (
            <div className={styles.body} style={setting(concert.venue)}>
              <p className={styles.top}>
                <span>{en ? "Georgi Peev" : "Георги Пеев"}</span>
                <span>{en ? "Concert" : "Концерт"}</span>
              </p>

              <time dateTime={concert.startsAt} className={styles.when}>
                <span className={styles.day}>{when.day}</span>
                <span className={styles.month}>
                  {when.month} <span className={styles.year}>{when.year}</span>
                </span>
                <span className={styles.hour}>
                  {when.weekday} <span className={styles.clock}>{when.time}</span>
                </span>
              </time>

              <div>
                <Heading className={styles.venue}>{concert.venue}</Heading>
                <p className={styles.city}>
                  {concert.city}
                  {concert.note && <> · {concert.note}</>}
                </p>
              </div>
            </div>
          ),
        }}
        stub={{
          ...(concert.ticketUrl ? { href: concert.ticketUrl } : { to: page }),
          print: (
            <div className={styles.stub}>
              <p className={styles.label}>
                <span className="unseen">{left.said}. </span>
                <span aria-hidden="true" className={styles.count} data-long={left.large.length > 3 || undefined}>
                  {left.large}
                </span>
                <span aria-hidden="true">{left.small}</span>
              </p>
              <p className={styles.admit}>
                {concert.ticketUrl ? (
                  <>
                    {en ? "Tickets" : "Билети"} <span aria-hidden="true">↗</span>
                  </>
                ) : (
                  <>
                    {en ? "Details" : "Повече"} <span aria-hidden="true">→</span>
                  </>
                )}
                {/* A list of the links on a page is read without what is round them. */}
                <i className="unseen">: {concert.venue}</i>
              </p>
            </div>
          ),
        }}
      />
    </article>
  );
}

/**
 * How large the name of the place and the day are set, in centimetres of the
 * card. A compositor would do the same: "Летен театър" fills the line, while
 * the full name of a palace of culture takes two or three lines of something
 * smaller, and the numeral above gives up some of its height to them.
 */
function setting(venue: string): CSSProperties {
  const size = venue.length <= 14 ? 1.22 : venue.length <= 26 ? 1 : venue.length <= 48 ? 0.82 : 0.66;

  return { "--venue": size, ...(venue.length > 14 && { "--day": venue.length > 26 ? 3.7 : 4.1 }) } as CSSProperties;
}
