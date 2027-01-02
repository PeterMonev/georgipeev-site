import type { Lang } from "../../../api/types";
import type { Question } from "./adminContext";
import { inOneLine } from "./describeFailure";
import { useNotify } from "./useAdmin";
import { useRemove } from "./useRemove";

type Row = { id: string; isPublished: boolean };

/**
 * The two things every list can do to a row without opening it: show it on the
 * site or take it off, and delete it. A switch moves on the screen first and
 * goes back if the server disagrees, because one that waits for the network
 * before it moves feels broken.
 */
export function useRowActions<T extends Row>({
  lang,
  change,
  publish,
  remove,
  question,
  waits,
}: {
  lang: Lang;
  change: (edit: (rows: T[]) => T[]) => void;
  publish: (id: string, published: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
  question: (row: T) => Question;
  /** Whether a row that is switched on still waits for its day to be seen. */
  waits?: (row: T) => boolean;
}) {
  const en = lang === "en";
  const notify = useNotify();
  const askAndDelete = useRemove(lang);

  async function setPublished(row: T, isPublished: boolean) {
    const show = (value: boolean) =>
      change((rows) => rows.map((r) => (r.id === row.id ? { ...r, isPublished: value } : r)));

    show(isPublished);

    try {
      await publish(row.id, isPublished);
      notify.ok(
        isPublished
          ? waits?.(row)
            ? en ? "It will appear on the site on its day." : "Ще се появи на сайта, когато ѝ дойде денят."
            : en ? "Visitors can see it now." : "Вече се вижда на сайта."
          : en ? "Off the site, and kept here as a draft." : "Вече не се вижда на сайта. Остава тук като чернова.",
      );
    } catch (caught: unknown) {
      show(!isPublished);
      notify.bad(inOneLine(caught, lang));
    }
  }

  async function askAndRemove(row: T) {
    if (await askAndDelete(question(row), () => remove(row.id))) {
      change((rows) => rows.filter((r) => r.id !== row.id));
    }
  }

  return { setPublished, askAndRemove };
}
