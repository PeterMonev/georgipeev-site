import type { Lang } from "../../api/types";
import styles from "./Ticket.module.css";
import { useWords } from "../../site/useWords";
import { TicketCard } from "./TicketCard";

/** No dates announced: the ticket is there, and nothing is printed on it yet. */
export function BlankTicket({ lang }: { lang: Lang }) {
  const t = useWords(lang);

  return (
    <TicketCard
      body={{
        print: (
          <div className={styles.body}>
            <p className={styles.top}>
              <span>{t("site.name")}</span>
              <span>{t("concerts.ticket")}</span>
            </p>
            <div>
              <h2 className={styles.blank}>{t("concerts.empty")}</h2>
              <p className={styles.city}>
                {t("concerts.emptyText")}
              </p>
            </div>
          </div>
        ),
      }}
      stub={{ print: null }}
    />
  );
}
