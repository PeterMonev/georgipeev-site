import type { Lang } from "../../../api/types";
import type { Question } from "./adminContext";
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
}: {
  lang: Lang;
  change: (edit: (rows: T[]) => T[]) => void;
  publish: (id: string, published: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
  question: (row: T) => Question;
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
          ? en ? "Visitors can see it now." : "Вече се вижда на сайта."
          : en ? "Off the site, and kept here as a draft." : "Вече не се вижда на сайта. Остава тук като чернова.",
      );
    } catch {
      show(!isPublished);
      notify.bad(en ? "That did not work. Try again." : "Не се получи. Опитай пак.");
    }
  }

  async function askAndRemove(row: T) {
    if (await askAndDelete(question(row), () => remove(row.id))) {
      change((rows) => rows.filter((r) => r.id !== row.id));
    }
  }

  return { setPublished, askAndRemove };
}
