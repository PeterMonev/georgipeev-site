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
  onPick,
}: {
  lang: Lang;
  onPick: (place: { city: Localized; venue: Localized }) => void;
}) {
  const en = lang === "en";
  const notify = useNotify();
  const { state } = useLoad(listAdminConcerts);

  // A convenience: while it loads, or if it does not, the fields below work.
  if (state.status !== "ready" || state.data.length === 0) return null;

  const places = new Map<string, ConcertAdminListItem>();
  for (const concert of state.data) {
    const key = `${concert.city}\n${concert.venue}`;
    if (!places.has(key)) places.set(key, concert);
  }

  async function pick(concert: ConcertAdminListItem) {
    try {
      // The list speaks only Bulgarian; the concert itself has both.
      const { city, venue } = await getAdminConcert(concert.id);
      onPick({ city, venue });
    } catch {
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
