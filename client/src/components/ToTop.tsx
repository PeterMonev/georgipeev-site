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

    function measure() {
      request = 0;
      const whole = document.documentElement.scrollHeight - window.innerHeight;
      element!.style.setProperty("--played", clamp(window.scrollY / Math.max(1, whole)).toFixed(4));
      element!.style.setProperty("--turn", `${Math.round(window.scrollY / 4)}deg`);
      // inert and not only invisible: a button that cannot be seen must not be
      // what the keyboard lands on.
      const film = document.querySelector<HTMLElement>("[data-show]")?.offsetHeight ?? 0;
      element!.inert = window.scrollY < Math.max(window.innerHeight * 1.5, film);
    }

    const ask = () => {
      if (request === 0) request = requestAnimationFrame(measure);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);

    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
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
