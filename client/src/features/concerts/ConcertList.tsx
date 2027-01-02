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
import { useWords } from "../../site/useWords";
import { TicketOutline, Trouble } from "./Waiting";

/**
 * The programme: the next concert as the ticket to it, the rest as dates.
 *
 * The first one is set apart because it is the only one with a hurry in it.
 * Everything after it is there to be looked through.
 */
export function ConcertList({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const state = useConcerts(lang);
  usePageTitle(t("site.concerts"), lang);

  const [next, ...later] = state.status === "ready" ? state.concerts : [];

  return (
    <section>
      <PageHead
        title={t("site.concerts")}
        lede={t("concerts.intro")}
      />

      {state.status === "loading" && <TicketOutline lang={lang} />}

      {state.status === "error" && (
        <Trouble what={t("other.failed")} lang={lang} />
      )}

      {state.status === "ready" && next === undefined && <BlankTicket lang={lang} />}

      {next !== undefined && (
        <div className={styles.next}>
          <Reveal as="p" className="kicker">
            {t("concerts.next")}
          </Reveal>
          <Ticket concert={next} lang={lang} />
        </div>
      )}

      {later.length > 0 && (
        <>
          <Reveal as="p" className={`kicker ${styles.later}`}>
            {t("concerts.later")}
          </Reveal>
          <ConcertRows concerts={later} lang={lang} />
        </>
      )}

      {state.status !== "loading" && <Invitation lang={lang} />}
    </section>
  );
}
