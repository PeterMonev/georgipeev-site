import type { ReactNode } from "react";
import type { Lang } from "../../../api/types";
import { FieldError } from "../../../components/FieldError";
import f from "../../../styles/adminForm.module.css";
import type { Outcome } from "./useEditor";

/**
 * Always in reach at the bottom of a form, however long the form is. It says
 * whether there is anything to save, and keeps what is wrong beside the button
 * that could not do its work. On a phone it takes the place of the tab bar:
 * a form is one thing at a time.
 */
export function SaveBar({
  lang,
  isNew = false,
  isDirty,
  outcome,
  children,
}: {
  lang: Lang;
  isNew?: boolean;
  isDirty: boolean;
  outcome: Outcome;
  /** What is decided together with saving: the switch for the site. */
  children?: ReactNode;
}) {
  const en = lang === "en";
  const isSaving = outcome.status === "submitting";
  const problem = outcome.status === "failed" ? outcome.errors.form : undefined;
  const isRefused = outcome.status === "failed" && Object.keys(outcome.errors).length > 0;

  function state(): string {
    if (isSaving) return en ? "Saving…" : "Записва се…";
    if (isRefused && problem === undefined) return en ? "Something above needs a look" : "Нещо по-горе чака поправка";
    if (isDirty) return en ? "Not saved yet" : "Още не е записано";
    if (isNew) return en ? "Still empty" : "Още е празно";
    return en ? "Everything is saved" : "Всичко е записано";
  }

  return (
    <div className={f.bar} data-savebar>
      {problem !== undefined && (
        <div className={f.problem}>
          <FieldError messages={problem} />
          {outcome.status === "failed" && outcome.isSignedOut && (
            <a href="/admin/login" target="_blank" rel="noopener" className="btn btn-quiet">
              {en ? "Sign in ↗" : "Към входа ↗"}
            </a>
          )}
        </div>
      )}
      <div className={f.barRow}>
        {children}
        <p className={f.state} data-dirty={isDirty} data-refused={isRefused} aria-live="polite">
          {state()}
        </p>
        <button type="submit" className="btn" disabled={isSaving} title="Ctrl + S">
          {en ? "Save" : "Запази"}
        </button>
      </div>
    </div>
  );
}
