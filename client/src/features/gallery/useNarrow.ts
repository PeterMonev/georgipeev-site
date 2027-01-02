import { useSyncExternalStore } from "react";

// The same width at which the type scale changes, see tokens.css.
const narrow = window.matchMedia("(max-width: 760px)");

function subscribe(listener: () => void) {
  narrow.addEventListener("change", listener);
  return () => narrow.removeEventListener("change", listener);
}

/**
 * Whether the screen is a narrow one. For the one thing CSS cannot decide:
 * which photographs share a row.
 */
export const useNarrow = () => useSyncExternalStore(subscribe, () => narrow.matches);
