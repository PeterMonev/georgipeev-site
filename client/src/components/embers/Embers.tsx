import { useEffect, useRef, useState, type RefObject } from "react";
import { wantsCalm } from "../../lib/motion";
import styles from "./Embers.module.css";
import { lightFire, type Face } from "./fire";

/**
 * Sixty pictures a second are enough for something that floats, however many
 * the screen can show. A little under a sixtieth, so that none is skipped when
 * the screen comes a moment early.
 */
const PAUSE = 1000 / 60 - 3;

/** A minute in: nobody should see the ash before it has spread. */
const BEGUN = 60;

/**
 * Ash in the air, glowing and going out, behind a page or in front of a stage.
 *
 *   page    stays in the window while whatever it stands in is scrolled past
 *   stage   fills the element it stands in
 *
 * It says nothing and is hidden from everyone who is not looking. Who has
 * asked for less movement gets a single picture of it, standing still.
 *
 * face is for a stage with a photograph on it: a flake in front of the curtain
 * is ash, and in front of a cheek it is a blemish. It is a ref because it
 * changes with the scroll, and is read as each picture is drawn.
 */
export function Embers({ over, face }: { over: "page" | "stage"; face?: RefObject<Face> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // The card can be taken away from a page and given back: then, once more.
  const [take, setTake] = useState(0);

  useEffect(() => {
    const element = canvas.current;
    if (element === null) return;
    const fire = lightFire(element);
    if (fire === null) return;

    const calm = wantsCalm();
    let request = 0;
    let last = 0;
    const paint = (now: number) => fire.draw(BEGUN + now / 1000, window.scrollY, face?.current);

    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      if (now - last < PAUSE) return;
      last = now;
      paint(now);
    };

    const sizes = new ResizeObserver(() => {
      fire.fit();
      paint(calm ? 0 : performance.now());
    });
    sizes.observe(element);

    // Not for a moment longer than it can be seen.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (entry.isIntersecting && !calm) request = requestAnimationFrame(tick);
    });
    watcher.observe(element);

    const lose = (event: Event) => {
      event.preventDefault();
      watcher.disconnect();
      cancelAnimationFrame(request);
    };
    const regain = () => setTake((n) => n + 1);
    element.addEventListener("webglcontextlost", lose);
    element.addEventListener("webglcontextrestored", regain);

    return () => {
      element.removeEventListener("webglcontextlost", lose);
      element.removeEventListener("webglcontextrestored", regain);
      watcher.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(request);
    };
  }, [take, face]);

  return (
    <div className={styles[over]} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
