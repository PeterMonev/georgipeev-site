import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";

/**
 * The three states a request can be in, and nothing else. A shape with three
 * independent fields would allow eight combinations, five of them nonsense --
 * "loading and failed", "done but empty and no error". Here those cannot be
 * written down, so they cannot happen.
 */
export type Answer<T> =
  | { status: "loading" }
  /** missing: the server answered, and the answer was that there is no such thing. */
  | { status: "error"; message: string; missing: boolean }
  | { status: "ready"; data: T };

/** What the server has already told us during this visit, by question. */
const kept = new Map<string, unknown>();

/**
 * Asks the server for something the public pages show, and remembers it.
 *
 * The second time the same thing is needed the page has it at once, and the
 * server is asked again behind it: going back to a list shows the list and not
 * the word "Loading", and if something has changed it changes a moment later.
 * It lasts as long as the page is open and no longer.
 *
 * key says what is being asked, language included, and null asks nothing. ask
 * may be a new function on every render; only a new key asks again.
 */
export function useAnswer<T>(key: string | null, ask: (signal: AbortSignal) => Promise<T>): Answer<T> {
  const [answer, setAnswer] = useState<{ key: string; state: Answer<T> } | null>(null);

  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });

  useEffect(() => {
    if (key === null) return;

    // Aborting does more than a "cancelled" flag would: the browser drops the
    // request, and the server stops the database query half way.
    const controller = new AbortController();

    latest
      .current(controller.signal)
      .then((data) => {
        kept.set(key, data);
        setAnswer({ key, state: { status: "ready", data } });
      })
      .catch((error: unknown) => {
        // An aborted request is not a failure: the page simply moved on.
        if (controller.signal.aborted) return;

        // Something that is gone must go from here too. Any other failure to
        // refresh is no reason to take away what is being read.
        const missing = error instanceof ApiError && error.status === 404;
        if (missing) kept.delete(key);
        if (kept.has(key)) return;

        const message = error instanceof Error ? error.message : "Unknown error";
        setAnswer({ key, state: { status: "error", message, missing } });
      });

    return () => controller.abort();
  }, [key]);

  // Loading is not stored, it is worked out: no answer yet to the question
  // being asked now, neither from this page nor from an earlier one.
  if (key === null) return { status: "loading" };
  if (answer?.key === key) return answer.state;
  if (kept.has(key)) return { status: "ready", data: kept.get(key) as T };
  return { status: "loading" };
}
