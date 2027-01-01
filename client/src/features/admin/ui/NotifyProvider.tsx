import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Lang } from "../../../api/types";
import { NotifyContext, type Notify } from "./adminContext";
import { Icon } from "./Icon";
import styles from "./Notify.module.css";

type Note = { id: number; tone: "ok" | "bad"; text: string };

/** Good news is glanced at; bad news has to be read, and perhaps acted on. */
const staysFor = { ok: 3_600, bad: 9_000 } as const;

export function NotifyProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setNotes((current) => current.filter((note) => note.id !== id));
  }, []);

  const add = useCallback(
    (tone: Note["tone"], text: string) => {
      const id = nextId.current++;
      // The same sentence twice is one sentence, and never more than three:
      // a stack of them covers the very thing it is talking about.
      setNotes((current) => [...current.filter((note) => note.text !== text), { id, tone, text }].slice(-3));
      window.setTimeout(() => dismiss(id), staysFor[tone]);
    },
    [dismiss],
  );

  const notify = useMemo<Notify>(
    () => ({ ok: (text) => add("ok", text), bad: (text) => add("bad", text) }),
    [add],
  );

  return (
    <NotifyContext value={notify}>
      {children}
      {/* Out of the page, so nothing around the page can clip it or cover it.
          The list is always there and only its items come and go: a screen
          reader announces what appears in a region it already knows. */}
      {createPortal(
        <ul className={styles.notes} role="status" aria-live="polite">
          {notes.map((note) => (
            <li key={note.id} className={`${styles.note} ${note.tone === "bad" ? styles.bad : ""}`}>
              <Icon name={note.tone === "bad" ? "warning" : "check"} />
              <span>{note.text}</span>
              <button
                type="button"
                onClick={() => dismiss(note.id)}
                aria-label={lang === "en" ? "Dismiss" : "Затвори"}
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </NotifyContext>
  );
}
