import { flushSync } from "react-dom";
import { wantsCalm } from "../../lib/motion";

/** The name the two pictures share while one turns into the other. */
const NAME = "photo";

/**
 * Changes the page so that one picture appears to become another.
 *
 * The browser takes a photograph of the page before and after, and wherever
 * the same name is found in both, it moves and stretches the one into the
 * other. So a name is given to what is leaving, the page is changed, and the
 * name goes to what has arrived. It must never be on two elements at once,
 * which is why it is handed over here and written in no stylesheet.
 *
 * to() is asked once the page has changed, and always: it is also the place for
 * what can only be done then. Without the browser's help, or for someone who
 * prefers calm, that is all there is to it, and the stylesheet fades the large
 * picture in.
 */
export function morph(from: HTMLElement | null, change: () => void, to: () => HTMLElement | null) {
  if (typeof document.startViewTransition !== "function" || wantsCalm() || from === null) {
    flushSync(change);
    to();
    return;
  }

  from.style.viewTransitionName = NAME;
  let arrived: HTMLElement | null = null;

  // Says what kind of change this is, so that the page's own transitions and
  // this one can each be styled without touching the other.
  document.documentElement.dataset.morph = "photo";
  // A page still being turned is cut short by this, and it is no longer that.
  delete document.documentElement.dataset.turning;

  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    // React would otherwise draw a moment later, after the second photograph.
    flushSync(change);
    arrived = to();
    if (arrived !== null) arrived.style.viewTransitionName = NAME;
  });

  const tidy = () => {
    if (arrived !== null) arrived.style.viewTransitionName = "";
    delete document.documentElement.dataset.morph;
  };
  // Two in a hurry: the second cuts the first short, and that is no error.
  transition.finished.then(tidy, tidy);
  transition.ready.catch(() => undefined);
}
