import { useEffect, useRef, type RefObject } from "react";
import { clamp } from "./motion";

/**
 * Tells how far an element has travelled through the screen, 0 as its top
 * reaches the bottom edge and 1 as its bottom leaves at the top -- or, with
 * "pinned", 0 as it fills the screen and 1 as it is about to let go of it.
 *
 * onMove is called at most once a frame and only while the element is on the
 * screen. It is meant to write a CSS variable and nothing more: calling
 * setState from it would draw the page again on every step of the wheel.
 */
export function useScrolled(
  ref: RefObject<HTMLElement | null>,
  onMove: (progress: number, element: HTMLElement) => void,
  how: "through" | "pinned" = "through",
) {
  const latest = useRef(onMove);
  useEffect(() => {
    latest.current = onMove;
  });

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    let request = 0;

    function measure() {
      request = 0;
      const { top, height } = element!.getBoundingClientRect();
      const screen = window.innerHeight;
      const progress = how === "pinned" ? -top / (height - screen) : (screen - top) / (screen + height);
      latest.current(clamp(progress), element!);
    }

    const ask = () => {
      if (request === 0) request = requestAnimationFrame(measure);
    };

    const watcher = new IntersectionObserver(([entry]) => {
      window.removeEventListener("scroll", ask);
      if (entry.isIntersecting) window.addEventListener("scroll", ask, { passive: true });
      ask();
    });
    watcher.observe(element);
    window.addEventListener("resize", ask);

    return () => {
      watcher.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(request);
    };
  }, [ref, how]);
}
