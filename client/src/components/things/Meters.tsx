import { useEffect, useRef, type CSSProperties } from "react";
import { wantsCalm } from "../../lib/motion";
import { useSeen } from "../../lib/useSeen";
import { Thing } from "./Thing";
import things from "./things.json";
import styles from "./Meters.module.css";

/** Degrees from straight up, as the scale was printed: see DIAL in things.py. */
const REST = -47;
const ZERO = 19.5;
const MOST = 41;

/** A centimetre of the dial as a part of the picture's width, in cqw. */
const CM = 3;

/**
 * The two meters of a studio desk. Their lamps are low until something plays;
 * then they come up, and the needles go with the music.
 *
 * The player is a page of its own and tells nobody how loud it is, so the
 * needles are led by a drummer and not by the song.
 */
export function Meters({ isPlaying, className }: { isPlaying: boolean; className?: string }) {
  const box = useSeen<HTMLDivElement>();
  const left = useRef<HTMLSpanElement>(null);
  const right = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const needles = [left.current!, right.current!];
    const stops = needles.map((needle, i) => (isPlaying ? play(needle, i) : rest(needle, i)));
    return () => stops.forEach((stop) => stop());
  }, [isPlaying]);

  const [width, height] = things.shapes.meters;
  const tall = height! / width!;

  return (
    <div ref={box} className={className}>
      <Thing name="meters" sizes="(max-width: 760px) 60vw, 640px" lit={isPlaying ? 1 : 0.45}>
        {things.meters.map((dial, i) => (
          <span
            key={i}
            className={styles.dial}
            style={
              {
                "--cm": `${CM}cqw`,
                left: `${dial.at[0]! * 100}%`,
                top: `${dial.at[1]! * 100}%`,
                // The dial stands at an angle to the camera, and the needle
                // has to lie in it: one centimetre to the right and one down,
                // the way the camera saw them.
                transform: `matrix(${[
                  dial.right[0]! * 100,
                  dial.right[1]! * 100 * tall,
                  -dial.up[0]! * 100,
                  -dial.up[1]! * 100 * tall,
                ].map((n) => (n / CM).toFixed(5)).join(",")},0,0)`,
              } as CSSProperties
            }
          >
            <span ref={i === 0 ? left : right} className={styles.needle} />
          </span>
        ))}
      </Thing>
    </div>
  );
}

const turned = (angle: number) => `rotate(${angle.toFixed(1)}deg)`;

/** Moves a needle, and says when it is there. The browser does it by itself, off the page's own thread. */
function swing(needle: HTMLElement, from: number, to: number, duration: number, easing: string): Animation {
  return needle.animate([{ transform: turned(from) }, { transform: turned(to) }], { duration, easing, fill: "forwards" });
}

/** Where a needle is now, so that the next movement begins there. */
function angleOf(needle: HTMLElement): number {
  const matrix = new DOMMatrixReadOnly(getComputedStyle(needle).transform);
  return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
}

/** Ninety-six to the minute, louder on the one, and never twice the same. */
function play(needle: HTMLElement, side: number) {
  if (wantsCalm()) {
    needle.style.transform = turned(ZERO);
    return () => void (needle.style.transform = "");
  }

  const BEAT = 312;
  let count = 0;
  let at = angleOf(needle);
  let now: Animation | null = null;
  let isOver = false;

  function next() {
    if (isOver) return;
    const strong = count % 4 === 0 ? 1 : count % 2 === 0 ? 0.72 : 0.45;
    const to = Math.min(MOST, -26 + strong * 50 + (Math.random() - 0.5) * 22 + side * 3);
    count++;
    const before = now;
    // Up at once and down slowly, as a real one goes.
    now = swing(needle, at, to, BEAT * (to > at ? 0.72 : 1), to > at ? "cubic-bezier(.2,.9,.3,1)" : "cubic-bezier(.4,.1,.6,1)");
    before?.cancel();
    at = to;
    now.onfinish = next;
  }

  next();
  return () => {
    isOver = true;
    const stood = angleOf(needle);
    now?.cancel();
    swing(needle, stood, REST, 1100, "cubic-bezier(.3,.1,.3,1)");
  };
}

/** Switched on when it comes into view: both jump, and fall back to rest. */
function rest(needle: HTMLElement, side: number) {
  if (wantsCalm()) return () => {};

  let now: Animation | null = null;
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry!.isIntersecting) return;
    watcher.disconnect();
    if (angleOf(needle) > REST + 2) return; // still falling after a song
    now = needle.animate(
      [
        { transform: turned(REST), easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: turned(ZERO + side * 5), offset: 0.3, easing: "cubic-bezier(.4,0,.5,1)" },
        { transform: turned(REST + 7), offset: 0.78, easing: "ease-in-out" },
        { transform: turned(REST) },
      ],
      { duration: 1900, delay: 500 + side * 90 },
    );
  });
  watcher.observe(needle);

  return () => {
    watcher.disconnect();
    now?.pause();
  };
}
