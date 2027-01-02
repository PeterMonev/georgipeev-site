import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router";
import type { Lang } from "../../../api/types";
import { guardHistory } from "../../../lib/historyGuard";
import { LeaveContext, type Leave, type Loss } from "./adminContext";
import { useAsk } from "./useAdmin";

/** Where in its own history the router is; it writes the number there itself. */
function historyIndex(): number | null {
  const state: unknown = window.history.state;
  if (typeof state !== "object" || state === null || !("idx" in state)) return null;
  return typeof state.idx === "number" ? state.idx : null;
}

/**
 * Asks before a page is left with something unsaved on it.
 *
 * There are three ways out of a page, and the router's own answer to this
 * question exists only for the kind of router this site does not use. So each
 * way is watched where it starts: a link by its click, the back button by the
 * history event, and closing the tab by the event the browser has for it.
 * Saving moves on by itself and is none of the three, so it is never asked.
 */
export function LeaveProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const en = lang === "en";
  const ask = useAsk();
  const navigate = useNavigate();
  // A ref and not state: nothing on the screen depends on it, only the
  // listeners below, and they read it at the moment something happens.
  // By who said so: on one page pictures may be going up while a description
  // could not be saved, and the end of the one is not the end of the other.
  const unsaved = useRef(new Map<string, Loss | undefined>());
  // Where that unsaved page is, to know which way the back button went.
  const here = useRef<number | null>(null);

  const setDirty = useCallback((who: string, isDirty: boolean, loss?: Loss) => {
    if (isDirty) unsaved.current.set(who, loss);
    else unsaved.current.delete(who);
    here.current = historyIndex();
  }, []);

  const mayLeave = useCallback(async () => {
    if (unsaved.current.size === 0) return true;

    return ask({
      ...([...unsaved.current.values()].at(-1) ?? {
        title: en ? "Leave without saving?" : "Излизаш, без да запишеш?",
        text: en
          ? "What you changed on this page has not been saved and will be lost."
          : "Промените на тази страница още не са записани и ще се изгубят.",
      }),
      yes: en ? "Leave" : "Излез",
      no: en ? "Stay here" : "Остани",
      isDanger: true,
    });
  }, [ask, en]);

  useEffect(() => {
    function closing(event: BeforeUnloadEvent) {
      // The browser shows its own words here, whatever we would rather say.
      if (unsaved.current.size > 0) event.preventDefault();
    }

    async function clicked(event: MouseEvent) {
      if (unsaved.current.size === 0 || event.button !== 0) return;
      // A new tab leaves this one where it is.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link === null || link.target === "_blank" || link.hasAttribute("download")) return;
      // mailto: and tel: open another program, and # stays on the page.
      if (link.origin !== window.location.origin) return;
      if (link.pathname === window.location.pathname) return;

      // Before React hears of it: this listener is on the document and in the
      // capture phase, above everything the app has drawn.
      event.preventDefault();
      event.stopPropagation();

      const to = link.pathname + link.search + link.hash;
      if (await mayLeave()) {
        unsaved.current.clear();
        await navigate(to);
      }
    }

    // The history event that our own step back onto the page sets off.
    let isReturning = false;

    async function moved(event: PopStateEvent) {
      if (isReturning) {
        isReturning = false;
        event.stopImmediatePropagation();
        return;
      }

      const there = historyIndex();
      if (unsaved.current.size === 0 || here.current === null || there === null || here.current === there) return;

      // The address has already changed by now, so it is put back first and
      // the question is asked on the page it is about.
      event.stopImmediatePropagation();
      const step = there - here.current;
      isReturning = true;
      window.history.go(-step);

      if (await mayLeave()) {
        unsaved.current.clear();
        window.history.go(step);
      }
    }

    const onClick = (event: MouseEvent) => void clicked(event);

    window.addEventListener("beforeunload", closing);
    document.addEventListener("click", onClick, { capture: true });
    const unguard = guardHistory((event) => void moved(event));

    return () => {
      window.removeEventListener("beforeunload", closing);
      document.removeEventListener("click", onClick, { capture: true });
      unguard();
    };
  }, [mayLeave, navigate]);

  const leave = useMemo<Leave>(() => ({ setDirty, mayLeave }), [setDirty, mayLeave]);

  return <LeaveContext value={leave}>{children}</LeaveContext>;
}
