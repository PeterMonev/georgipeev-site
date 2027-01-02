import { useEffect, useRef } from "react";
import type { Lang } from "../api/types";
import { clamp, wantsCalm } from "../lib/motion";
import styles from "./ToTop.module.css";

/**
 * Back to the top: a small record that the page turns as it is scrolled.
 *
 * The thread of light round it is how much of the page has been played. It
 * comes out after a screen and a half, when going back has become a distance,
 * and never during the film on the home page, where there is a larger one.
 */
export function ToTop({ lang }: { lang: Lang }) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = button.current;
    if (element === null) return;
    let request = 0;
    let whole = 1;
    let from = 0;

    // The page is measured when it grows, and not at every step of the scroll.
    function measure() {
      whole = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const film = document.querySelector<HTMLElement>("[data-show]")?.offsetHeight ?? 0;
      from = Math.max(window.innerHeight * 1.5, film);
      ask();
    }

    function follow() {
      request = 0;
      // inert and not only invisible: a button that cannot be seen must not be
      // what the keyboard lands on.
      const isAway = window.scrollY < from;
      if (element!.inert !== isAway) element!.inert = isAway;
      if (isAway) return;
      element!.style.setProperty("--played", clamp(window.scrollY / whole).toFixed(3));
      element!.style.setProperty("--turn", `${Math.round(window.scrollY / 4)}deg`);
    }

    const ask = () => {
      if (request === 0) request = requestAnimationFrame(follow);
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    window.addEventListener("scroll", ask, { passive: true });

    return () => {
      window.removeEventListener("scroll", ask);
      sizes.disconnect();
      cancelAnimationFrame(request);
    };
  }, []);

  return (
    <button
      ref={button}
      type="button"
      inert
      className={styles.top}
      aria-label={lang === "en" ? "Back to the top" : "Към началото"}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: wantsCalm() ? "instant" : "smooth" });
        document.getElementById("main")?.focus({ preventScroll: true });
      }}
    >
      <span className={styles.disc} />
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30.5" pathLength="1" />
      </svg>
    </button>
  );
}
