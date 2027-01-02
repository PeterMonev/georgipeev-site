import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../../api/client";
import { useAuth } from "../../auth/useAuth";

export type Loaded<T> =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "error" }
  | { status: "ready"; data: T };

/** An answer, together with what it was an answer to. */
type Answer<T> = { to: unknown; state: Loaded<T> };

/**
 * Asks the server for what an admin page shows, and keeps the answer.
 *
 * `load` has to be the same function for as long as the question is the same:
 * one from the api folder as it is, or one in useCallback when it needs an id.
 * A new function is a new question, and the old answer stops counting at once
 * instead of being shown under the new address.
 */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>) {
  const { signOut } = useAuth();
  const [answer, setAnswer] = useState<Answer<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal)
      .then((data) => setAnswer({ to: load, state: { status: "ready", data } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        if (error instanceof ApiError && error.status === 401) {
          // Two weeks have passed, or the password was changed elsewhere. The
          // gate around the admin does the rest once it knows.
          signOut().catch(() => {});
          return;
        }

        const isGone = error instanceof ApiError && error.status === 404;
        setAnswer((previous) =>
          // Asked again behind what is being read: no reason to take it away.
          previous?.to === load && previous.state.status === "ready" && !isGone
            ? previous
            : { to: load, state: { status: isGone ? "notFound" : "error" } },
        );
      });

    return () => controller.abort();
  }, [load, attempt, signOut]);

  /** Asks again, for the button under "it did not load". */
  const reload = useCallback(() => {
    setAnswer(null);
    setAttempt((n) => n + 1);
  }, []);

  /** Asks again while the last answer stays on the screen. */
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  /** A local edit of what the server has already confirmed. */
  const change = useCallback((edit: (data: T) => T) => {
    setAnswer((previous) =>
      previous?.state.status === "ready"
        ? { ...previous, state: { status: "ready", data: edit(previous.state.data) } }
        : previous,
    );
  }, []);

  const state: Loaded<T> = answer === null || answer.to !== load ? { status: "loading" } : answer.state;

  return { state, reload, refresh, change };
}
