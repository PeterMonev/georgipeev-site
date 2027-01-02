import type { CSSProperties } from "react";
import type { Lang } from "../../api/types";
import { fromSofiaLocal } from "../../lib/sofiaTime";
import print from "../concerts/Ticket.module.css";
import { TicketCard } from "../concerts/TicketCard";
import { whenOf } from "../concerts/when";
import { occasionOf, type Values } from "./enquiry";
import styles from "./YourTicket.module.css";

/**
 * The evening that was asked about, printed on a ticket with its stub torn off.
 *
 * Only an echo of the form, so a screen reader is not told about it.
 */
export function YourTicket({ values, lang }: { values: Values; lang: Lang }) {
  const en = lang === "en";
  // No day yet while nothing is written, and while the year is half typed.
  const day = fromSofiaLocal(`${values.eventDate}T00:00`);
  const when = day === null ? null : whenOf(day, lang);
  const name = values.name.trim();
  const occasion = occasionOf(values, lang) || (en ? "Your evening" : "Вашата вечер");

  return (
    <div aria-hidden="true">
      <TicketCard
        shape="tall"
        torn
        body={{
          print: (
            <div className={print.body}>
              <p className={print.top}>
                <span>{en ? "Georgi Peev" : "Георги Пеев"}</span>
                <span>{en ? "Enquiry" : "Запитване"}</span>
              </p>

              {when === null ? (
                <p className={styles.soon}>{en ? "Date to be agreed" : "Дата по уговорка"}</p>
              ) : (
                <p className={print.when}>
                  <span className={print.day}>{when.day}</span>
                  <span className={print.month}>
                    {when.month} <span className={print.year}>{when.year}</span>
                  </span>
                  <span className={print.hour}>{when.weekday}</span>
                </p>
              )}

              <div style={{ "--venue": occasion.length > 14 ? 0.88 : occasion.length > 12 ? 0.98 : 1.14 } as CSSProperties}>
                <p className={`${print.venue} ${styles.occasion}`}>
                  {occasion}
                </p>
                <p className={`${print.city} ${styles.name}`}>
                  {name === "" ? "\u00a0" : en ? `for ${name}` : `за ${name}`}
                </p>
              </div>
            </div>
          ),
        }}
        stub={{ print: <p className={print.admit}>{en ? "Sent" : "Изпратено"}</p> }}
      />
    </div>
  );
}
