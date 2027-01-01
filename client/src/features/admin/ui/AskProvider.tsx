import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "../../../api/types";
import { AskContext, type Ask, type Question } from "./adminContext";
import styles from "./Ask.module.css";

type Pending = { question: Question; answer: (yes: boolean) => void };

/**
 * The one dialog that asks "are you sure". It replaces window.confirm, which
 * speaks the browser's language, looks like a warning from the system, and
 * can be switched off for good with a tick.
 *
 * A native <dialog>: the browser keeps the focus inside, closes it on Escape
 * and puts the focus back where it was.
 */
export function AskProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const en = lang === "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const ask = useCallback<Ask>(
    (question) => new Promise((resolve) => setPending({ question, answer: resolve })),
    [],
  );

  useEffect(() => {
    if (pending !== null) dialog.current?.showModal();
  }, [pending]);

  /** Every way out ends here: a button, Escape, a click beside the card. */
  function settle() {
    pending?.answer(dialog.current?.returnValue === "yes");
    setPending(null);
  }

  return (
    <AskContext value={ask}>
      {children}
      {pending !== null && (
        <dialog
          ref={dialog}
          className={styles.dialog}
          aria-labelledby="ask-title"
          onClose={settle}
          onClick={(event) => {
            // The card fills the dialog, so a click on the dialog itself was
            // a click on the shade around it.
            if (event.target === event.currentTarget) event.currentTarget.close("no");
          }}
        >
          {/* method="dialog": the button's value becomes the dialog's answer. */}
          <form method="dialog" className={styles.card}>
            <h2 id="ask-title">{pending.question.title}</h2>
            {pending.question.text !== undefined && <p>{pending.question.text}</p>}
            <div className={styles.buttons}>
              {/* The harmless one comes first, and so it has the focus. */}
              <button type="submit" value="no" className="btn btn-quiet">
                {pending.question.no ?? (en ? "Cancel" : "Отказ")}
              </button>
              <button
                type="submit"
                value="yes"
                className={`btn ${pending.question.isDanger ? styles.danger : ""}`}
              >
                {pending.question.yes}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </AskContext>
  );
}
