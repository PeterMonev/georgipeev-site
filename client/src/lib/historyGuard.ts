/**
 * The first word on the back button.
 *
 * Whoever listens first may stop the event, and for history events the browser
 * asks the listeners strictly in the order they came: asking for the capture
 * phase changes nothing. The router starts listening as soon as it is on the
 * page, long before the admin is even downloaded. So this listener is put in
 * place when the app's code is read, and the admin only says what it should do.
 */
type Guard = (event: PopStateEvent) => void;

let current: Guard | null = null;

window.addEventListener("popstate", (event) => current?.(event));

/** Sets the guard, and returns what takes it away again. */
export function guardHistory(guard: Guard): () => void {
  current = guard;
  return () => {
    if (current === guard) current = null;
  };
}
