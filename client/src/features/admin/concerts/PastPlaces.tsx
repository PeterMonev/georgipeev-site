import { useEffect, useRef } from "react";
import { getAdminConcert, listAdminConcerts } from "../../../api/adminConcerts";
import type { ConcertAdminListItem, Lang, Localized } from "../../../api/types";
import f from "../../../styles/adminForm.module.css";
import { useLoad } from "../ui/useLoad";
import { useNotify } from "../ui/useAdmin";

/** As many as fit on two lines of a phone. */
const atMost = 5;

/**
 * Places he has sung at before. One press writes the town and the venue in
 * both languages, the way they were written the last time.
 */
export function PastPlaces({
  lang,
  written,
  onPick,
}: {
  lang: Lang;
  /** What the two fields hold now, in any form that changes when they do. */
  written: string;
  onPick: (place: { city: Localized; venue: Localized }) => void;
}) {
  const en = lang === "en";
  const notify = useNotify();
  const { state } = useLoad(listAdminConcerts);

  // The answer may take its time. It counts only if nothing has happened
  // since: no other place was pressed, and nobody has begun to write by hand.
  const presses = useRef(0);
  const now = useRef(written);
  useEffect(() => {
    now.current = written;
  });

  // A convenience: while it loads, or if it does not, the fields below work.
  if (state.status !== "ready" || state.data.length === 0) return null;

  const places = new Map<string, ConcertAdminListItem>();
  for (const concert of state.data) {
    const key = `${concert.city}\n${concert.venue}`;
    if (!places.has(key)) places.set(key, concert);
  }

  async function pick(concert: ConcertAdminListItem) {
    const press = ++presses.current;
    const before = now.current;
    const isLate = () => press !== presses.current || before !== now.current;

    try {
      // The list speaks only Bulgarian; the concert itself has both.
      const { city, venue } = await getAdminConcert(concert.id);
      if (!isLate()) onPick({ city, venue });
    } catch {
      if (isLate()) return;
      notify.bad(en ? "That did not load. Write it in by hand." : "Не се зареди. Напиши го на ръка.");
    }
  }

  return (
    <div>
      <span className={f.hint}>{en ? "You have sung here before:" : "Тук вече си пял:"}</span>
      <div className={f.chips}>
        {[...places.values()].slice(0, atMost).map((concert) => (
          <button key={concert.id} type="button" onClick={() => void pick(concert)}>
            {concert.city}, {concert.venue}
          </button>
        ))}
      </div>
    </div>
  );
}
