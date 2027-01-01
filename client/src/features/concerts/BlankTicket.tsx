import type { Lang } from "../../api/types";
import styles from "./Ticket.module.css";
import { TicketCard } from "./TicketCard";

/** No dates announced: the ticket is there, and nothing is printed on it yet. */
export function BlankTicket({ lang }: { lang: Lang }) {
  const en = lang === "en";

  return (
    <TicketCard
      body={{
        print: (
          <div className={styles.body}>
            <p className={styles.top}>
              <span>{en ? "Georgi Peev" : "Георги Пеев"}</span>
              <span>{en ? "Concert" : "Концерт"}</span>
            </p>
            <div>
              <h2 className={styles.blank}>{en ? "No dates announced yet" : "Още няма обявени дати"}</h2>
              <p className={styles.city}>
                {en ? "The next one will be printed here." : "Следващата ще е напечатана тук."}
              </p>
            </div>
          </div>
        ),
      }}
      stub={{ print: null }}
    />
  );
}
