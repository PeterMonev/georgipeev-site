import { useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigationType, type Location } from "react-router";
import { wantsCalm } from "../lib/motion";

/** Where each page of this visit had been scrolled to, by its history key. */
const places = new Map<string, number>();

/** Where the place is kept when the page itself is loaded again. */
const KEPT = "gp.place";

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
 * the browser cannot do for lists that are still being fetched. The same goes
 * for loading the page again, which a phone also does by itself to a tab that
 * it had put away.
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
    const keep = () => {
      try {
        sessionStorage.setItem(KEPT, JSON.stringify({ href: window.location.href, y: window.scrollY }));
      } catch {
        // A browser that stores nothing begins at the top, as it always has.
      }
    };
    window.addEventListener("pointerdown", remember, { passive: true });
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pointerdown", remember);
      window.removeEventListener("pagehide", keep);
    };
  }, []);

  useEffect(() => {
    const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (load?.type === "reload" || load?.type === "back_forward") {
      try {
        const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as { href: string; y: number } | null;
        if (kept?.href === window.location.href) settle(kept.y, 3000);
      } catch {
        // The same.
      }
    } else if (window.location.hash !== "") {
      // The browser looked for the heading before there was a page to look in.
      heading(window.location.hash)?.scrollIntoView();
    }
  }, []);

  useLayoutEffect(() => {
    if (location.key === shown.key && location.pathname === shown.pathname) return;

    places.set(shown.key, window.scrollY);
    const place = kind === "POP" ? (places.get(location.key) ?? 0) : 0;
    const samePage = location.pathname === shown.pathname;

    const turn = () => {
      flushSync(() => setShown(location));
      if (!samePage) arrive(place);
      // The rest is for readers. At the desk an address that only says which
      // part of a list is shown must not move the list.
      else if (!location.pathname.startsWith("/admin")) stay(location, kind === "POP" ? place : null);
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

/** Puts the new page where it should be, and says so. */
function arrive(place: number) {
  settle(place);
  // Someone using a screen reader has to be told that they are elsewhere.
  document.getElementById("main")?.focus({ preventScroll: true });
}

/** A link to the page one is on already: to a heading in it, or to its top. */
function stay(location: Location, place: number | null) {
  if (place !== null) {
    // "default" is a step the router did not make: the link past the menu,
    // which the browser has followed by itself.
    if (location.key !== "default") settle(place);
    return;
  }

  const behavior = wantsCalm() ? "instant" : "smooth";
  const target = heading(location.hash);
  if (target === null) {
    window.scrollTo({ top: 0, behavior });
    return;
  }

  target.scrollIntoView({ behavior });
  // The keyboard goes on from there too, and not from the link.
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

const heading = (hash: string) => document.getElementById(hash.slice(1));

/** Scrolls to a place, waiting for the page to be long enough to have it. */
function settle(place: number, patience = 1000) {
  window.scrollTo({ top: place, behavior: "instant" });
  if (place === 0) return;

  // A list may still be on its way from the server. A second is as long as is
  // worth waiting; and if the person scrolls meanwhile, it is theirs.
  const until = performance.now() + patience;
  let given = window.scrollY;
  const retry = () => {
    if (Math.abs(window.scrollY - given) > 2 || performance.now() > until) return;
    window.scrollTo({ top: place, behavior: "instant" });
    given = window.scrollY;
    if (Math.abs(given - place) > 1) requestAnimationFrame(retry);
  };
  requestAnimationFrame(retry);
}
