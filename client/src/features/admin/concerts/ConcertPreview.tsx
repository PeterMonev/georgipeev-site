import type { Lang } from "../../../api/types";
import { Ticket } from "../../concerts/Ticket";
import print from "../../concerts/Ticket.module.css";
import { TicketCard } from "../../concerts/TicketCard";
import { Preview, Written } from "../ui/Preview";
import p from "../ui/Preview.module.css";
import type { ConcertValues } from "./ConcertForm";

/**
 * The ticket visitors will see, printed while it is being written, and below
 * it what the concert's own page adds. It is the same ticket as on the site
 * and not a likeness of it, so it cannot fall behind when that one changes.
 */
export function ConcertPreview({
  lang,
  values,
  startsAt,
}: {
  lang: Lang;
  values: ConcertValues;
  startsAt: string | null;
}) {
  return (
    <Preview lang={lang}>
      {(read, shown) => {
        const en = shown === "en";
        const venue = read(values.venue);
        const city = read(values.city);
        const description = read(values.description);

        return (
          <>
            {/* To be looked at only: its links lead to a page that may not be
                there yet, and away from a form that is not saved. */}
            <div inert className={p.real}>
              {startsAt === null ? (
                <TicketCard
                  shape="tall"
                  body={{
                    print: (
                      <div className={print.body}>
                        <p className={print.top}>
                          <span>{en ? "Georgi Peev" : "Георги Пеев"}</span>
                          <span>{en ? "Concert" : "Концерт"}</span>
                        </p>
                        <p className={print.blank}>
                          <Written text="" instead={en ? "Day and hour" : "Ден и час"} />
                        </p>
                        <div>
                          <p className={print.blank}>
                            <Written text={venue} instead={en ? "Venue" : "Зала"} />
                          </p>
                          <p className={print.city}>
                            <Written text={city} instead={en ? "Town" : "Град"} />
                          </p>
                        </div>
                      </div>
                    ),
                  }}
                  stub={{ print: null }}
                />
              ) : (
                <Ticket
                  lang={shown}
                  shape="tall"
                  concert={{
                    slug: "",
                    startsAt,
                    venue: venue || (en ? "Venue" : "Зала"),
                    city: city || (en ? "Town" : "Град"),
                    note: read(values.note),
                    ticketUrl: values.ticketUrl.trim() || null,
                  }}
                />
              )}
            </div>

            {description !== "" && <p className={p.text}>{description}</p>}
          </>
        );
      }}
    </Preview>
  );
}
