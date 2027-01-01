import type { Lang } from "../../../api/types";
import { formatWhenParts } from "../../../lib/dates";
import { Preview, Written } from "../ui/Preview";
import p from "../ui/Preview.module.css";
import type { ConcertValues } from "./ConcertForm";

/** The concert as a row in the list of dates, and below it what its page adds. */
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
        const when = startsAt === null ? null : formatWhenParts(startsAt, shown);
        const note = read(values.note);
        const description = read(values.description);

        return (
          <>
            <div className={p.gig}>
              <div className={p.when}>
                <strong>{when?.day ?? <Written text="" instead="—" />}</strong>
                <span>{when === null ? <Written text="" instead={en ? "date" : "дата"} /> : `${when.month} · ${when.time}`}</span>
              </div>
              <div>
                <div className={p.title}>
                  <Written text={read(values.venue)} instead={en ? "Venue" : "Зала"} />
                </div>
                <p className={p.line}>
                  <Written text={read(values.city)} instead={en ? "Town" : "Град"} />
                  {note !== "" && <> · {note}</>}
                </p>
              </div>
            </div>

            {description !== "" && <p className={p.text}>{description}</p>}
            {values.ticketUrl.trim() !== "" && <span className={p.button}>{en ? "Tickets ↗" : "Билети ↗"}</span>}
          </>
        );
      }}
    </Preview>
  );
}
