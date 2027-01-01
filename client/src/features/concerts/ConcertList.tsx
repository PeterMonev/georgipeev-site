import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Reveal } from "../../components/Reveal";
import { usePageTitle } from "../../lib/usePageTitle";
import styles from "./ConcertList.module.css";
import { ConcertRows } from "./ConcertRows";
import { Invitation } from "./Invitation";
import { BlankTicket } from "./BlankTicket";
import { Ticket } from "./Ticket";
import { useConcerts } from "./useConcerts";
import { TicketOutline, Trouble } from "./Waiting";

/**
 * The programme: the next concert as the ticket to it, the rest as dates.
 *
 * The first one is set apart because it is the only one with a hurry in it.
 * Everything after it is there to be looked through.
 */
export function ConcertList({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useConcerts(lang);
  usePageTitle(en ? "Concerts" : "Концерти", lang);

  const concerts = state.status === "ready" ? state.concerts : [];
  const [next, ...later] = concerts;

  return (
    <section>
      <PageHead
        kicker={en ? "Live" : "На живо"}
        title={en ? "Concerts" : "Концерти"}
        aside={concerts.length > 0 ? count(concerts.length, en) : undefined}
      />

      {state.status === "loading" && <TicketOutline lang={lang} />}

      {state.status === "error" && (
        <Trouble what={en ? "The concerts did not load." : "Концертите не се заредиха."} lang={lang} />
      )}

      {state.status === "ready" && next === undefined && <BlankTicket lang={lang} />}

      {next !== undefined && (
        <div className={styles.next}>
          <Reveal as="p" className="kicker">
            {en ? "Next on stage" : "Следващото участие"}
          </Reveal>
          <Ticket concert={next} lang={lang} />
        </div>
      )}

      {later.length > 0 && <ConcertRows concerts={later} lang={lang} />}

      {state.status !== "loading" && <Invitation lang={lang} />}
    </section>
  );
}

function count(dates: number, en: boolean) {
  if (en) return dates === 1 ? "1 date" : `${dates} dates`;
  return dates === 1 ? "1 дата" : `${dates} дати`;
}
