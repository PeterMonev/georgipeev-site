import { useEffect, useState, type FormEvent, type RefObject } from "react";
import { ApiError, type FieldErrors } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { Lang } from "../../../api/types";
import { describeFailure } from "./describeFailure";
import { useNotify, useUnsavedChanges } from "./useAdmin";

export type Outcome =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "failed"; errors: FieldErrors; isSignedOut: boolean };

/**
 * What every form in the admin does the same way: holds the values, knows
 * whether they differ from what is saved, saves, and says how it went.
 *
 * `initial` is a function so that it runs once, on the first render, instead
 * of rebuilding the values on every keystroke and throwing them away.
 */
export function useEditor<Values>(initial: () => Values, lang: Lang, form: RefObject<HTMLFormElement | null>) {
  const notify = useNotify();
  const [values, setValues] = useState<Values>(initial);
  const [saved, setSaved] = useState<Values>(values);
  const [outcome, setOutcome] = useState<Outcome>({ status: "idle" });

  // The values are plain text, flags and pairs of texts, always built in the
  // same order: two of them are equal exactly when they are written the same.
  const isDirty = JSON.stringify(values) !== JSON.stringify(saved);
  const isSaving = outcome.status === "submitting";
  const errors: FieldErrors = outcome.status === "failed" ? outcome.errors : {};

  useUnsavedChanges(isDirty);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      // The code and not the letter: on a Bulgarian keyboard that key is "с".
      if (event.code !== "KeyS" || !(event.ctrlKey || event.metaKey) || event.altKey) return;
      // Otherwise the browser offers to save the web page to the disk.
      event.preventDefault();
      form.current?.requestSubmit();
    }

    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [form]);

  // After a refusal the cursor goes to the first field it was about, which on
  // a phone may be two screens above the button that was pressed.
  useEffect(() => {
    if (outcome.status !== "failed") return;
    const first = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "center" });
  }, [outcome, form]);

  /**
   * One setter for every field. K is "whichever key you pass" and Values[K] is
   * "the type of that key", so set("isPublished", "yes") is a compile error.
   * What was wrong with a field stops being shown once it is being corrected;
   * `field` is the server's name for it where the two differ.
   */
  function set<K extends keyof Values & string>(key: K, value: Values[K], field: string = key) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setOutcome((previous) =>
      previous.status === "failed" && field in previous.errors
        ? { ...previous, errors: Object.fromEntries(Object.entries(previous.errors).filter(([k]) => k !== field)) }
        : previous,
    );
  }

  /**
   * `check` names what is missing in the server's own codes, so the sentence
   * under a field is the same whoever noticed. `save` sends it, and gives back
   * the values as they are now stored, or nothing when it has moved on.
   */
  async function submit(
    event: FormEvent<HTMLFormElement>,
    check: () => FieldErrors,
    save: () => Promise<Values | undefined>,
  ) {
    event.preventDefault();
    if (isSaving) return;

    const problems = check();
    if (Object.keys(problems).length > 0) {
      setOutcome({ status: "failed", errors: translateErrors(problems, lang), isSignedOut: false });
      return;
    }

    setOutcome({ status: "submitting" });
    const sent = values;

    try {
      const stored = await save();
      if (stored !== undefined) {
        // On a slow line people go on writing. What was added after the button
        // was pressed stays, and counts as not saved yet.
        setValues((current) => (current === sent ? stored : current));
        setSaved(stored);
      }
      setOutcome({ status: "idle" });
      notify.ok(lang === "en" ? "Saved." : "Записано.");
    } catch (caught: unknown) {
      setOutcome({
        status: "failed",
        errors: describeFailure(caught, lang),
        isSignedOut: caught instanceof ApiError && caught.status === 401,
      });
    }
  }

  return { values, set, errors, outcome, isDirty, isSaving, submit };
}
