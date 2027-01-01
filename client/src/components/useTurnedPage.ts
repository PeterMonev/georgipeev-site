import { useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigationType, type Location } from "react-router";
import { wantsCalm } from "../lib/motion";

/** Where each page of this visit had been scrolled to, by its history key. */
const places = new Map<string, number>();

/** Where the last press was: a new page opens out of the link that led to it. */
let press = { x: 0.5, y: 0.5 };

/** The turn in progress, if there is one. */
let turning: ViewTransition | null = null;

/**
 * The address whose page should be on the screen.
 *
 * It lags a moment behind the real one. In that moment the browser takes a
 * picture of the page being left, and the new one opens over it as a growing
 * circle -- the same way the photograph comes out of the record's label on
 * the home page. How it looks is in global.css, under "turning the page".
 *
 * It also takes over from the browser the remembering of scroll positions: a
 * new page begins at its top, and going back returns to where one was, which
 * the browser cannot do for lists that are still being fetched.
 */
export function useTurnedPage(): Location {
  const location = useLocation();
  const kind = useNavigationType();
  const [shown, setShown] = useState(location);

  useEffect(() => {
    window.history.scrollRestoration = "manual";

    const remember = (event: PointerEvent) => {
      press = { x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight };
    };
    window.addEventListener("pointerdown", remember, { passive: true });
    return () => window.removeEventListener("pointerdown", remember);
  }, []);

  useLayoutEffect(() => {
    if (location.key === shown.key && location.pathname === shown.pathname) return;

    places.set(shown.key, window.scrollY);
    const place = kind === "POP" ? (places.get(location.key) ?? 0) : 0;
    const samePage = location.pathname === shown.pathname;

    const turn = () => {
      flushSync(() => setShown(location));
      if (!samePage) arrive(place);
    };

    // The admin is a tool, and a tool should not perform. Nor should a page
    // that the browser cannot photograph, or for someone who asked for calm.
    const plain =
      samePage ||
      typeof document.startViewTransition !== "function" ||
      wantsCalm() ||
      location.pathname.startsWith("/admin") ||
      shown.pathname.startsWith("/admin");

    // Never from inside this effect itself: React does not allow a page to be
    // drawn synchronously while it is still finishing the previous one.
    if (plain) {
      queueMicrotask(turn);
      return;
    }

    const root = document.documentElement;
    root.style.setProperty("--press-x", `${press.x * 100}%`);
    root.style.setProperty("--press-y", `${press.y * 100}%`);
    root.dataset.turning = "";
    const transition = document.startViewTransition(turn);
    turning = transition;
    const tidy = () => {
      if (turning === transition) delete root.dataset.turning;
    };
    // Pressing a second link during the first turn ends it early. That is not
    // an error, only a page turned quickly.
    transition.ready.catch(() => {});
    transition.finished.then(tidy, tidy);
  }, [location, shown, kind]);

  return shown;
}

/** Puts the new page where it should be, waiting for it to be long enough. */
function arrive(place: number) {
  window.scrollTo({ top: place, behavior: "instant" });

  // Someone using a screen reader has to be told that they are elsewhere.
  document.getElementById("main")?.focus({ preventScroll: true });
  if (place === 0) return;

  // The list on it may still be on its way from the server. A second is as
  // long as is worth waiting; and if the person scrolls, it is theirs.
  const until = performance.now() + 1000;
  let given = window.scrollY;
  const retry = () => {
    if (Math.abs(window.scrollY - given) > 2 || performance.now() > until) return;
    window.scrollTo({ top: place, behavior: "instant" });
    given = window.scrollY;
    if (Math.abs(given - place) > 1) requestAnimationFrame(retry);
  };
  requestAnimationFrame(retry);
}
