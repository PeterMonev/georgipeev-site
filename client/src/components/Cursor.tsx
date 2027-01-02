import { useEffect, useRef, useState } from "react";
import { clamp, hasFinePointer, wantsCalm } from "../lib/motion";
import styles from "./Cursor.module.css";

/** What the pointer is over that can be pressed. */
const PRESSABLE = "a, button, summary, label, select, [role='button'], [data-press]";
/**
 * Where the ordinary pointer says more than a record would. And in an open
 * dialog, which the browser draws above everything, this record included.
 */
const PLAIN = "input, textarea, select, [contenteditable], iframe, dialog";

/**
 * The pointer is a record: the same one that stands on the home page, seen
 * from above. It points with the hole in its middle.
 *
 * It lies exactly under the hand -- a pointer that trails behind is the first
 * thing people hate about such pointers -- and only its tilt and its turning
 * have any weight. Over something that can be pressed it grows and plays.
 */
export function Cursor() {
  const place = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const [wanted] = useState(() => hasFinePointer() && !wantsCalm());

  useEffect(() => {
    const at = place.current;
    const record = disc.current;
    if (!wanted || at === null || record === null) return;

    const root = document.documentElement;
    let x = 0;
    let y = 0;
    let request = 0;
    let before = 0;
    let angle = 0;
    let tiltX = 0;
    let tiltY = 0;
    let lastX = 0;
    let lastY = 0;
    let over = false;

    function tick(now: number) {
      const elapsed = Math.min(0.05, (now - before) / 1000);
      before = now;
      const ease = 1 - Math.exp(-elapsed * 10);

      // It leans the way it is being moved, like a plate carried by its
      // middle, and never past 22 degrees: beyond that it reads as an oval.
      const speedX = (x - lastX) / Math.max(elapsed, 0.008);
      const speedY = (y - lastY) / Math.max(elapsed, 0.008);
      lastX = x;
      lastY = y;
      tiltX += (clamp(-speedY / 60, -22, 22) - tiltX) * ease;
      tiltY += (clamp(speedX / 60, -22, 22) - tiltY) * ease;
      angle = (angle + elapsed * (over ? 200 : 40)) % 360;
      record!.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotateZ(${angle.toFixed(1)}deg)`;

      // At rest, and over nothing, there is nothing to draw.
      const still = !over && Math.abs(tiltX) + Math.abs(tiltY) < 0.1 && speedX === 0 && speedY === 0;
      request = still ? 0 : requestAnimationFrame(tick);
    }

    function wake() {
      if (request !== 0) return;
      before = performance.now();
      request = requestAnimationFrame(tick);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      at!.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const target = event.target instanceof Element ? event.target : null;
      const plain = target?.closest(PLAIN) != null;
      over = !plain && target?.closest(PRESSABLE) != null;
      // On the page only that there is a record at all: every element in it is
      // told to hide its own pointer, and would be asked again at each change.
      const kind = plain ? "plain" : "on";
      if (root.dataset.cursor !== kind) root.dataset.cursor = kind;
      if (at!.hasAttribute("data-over") !== over) at!.toggleAttribute("data-over", over);
      wake();
    }

    const press = () => at.toggleAttribute("data-down", true);
    const release = () => at.toggleAttribute("data-down", false);
    const leave = () => delete root.dataset.cursor;

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    root.addEventListener("pointerleave", leave);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      root.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(request);
      leave();
    };
  }, [wanted]);

  if (!wanted) return null;

  return (
    <div ref={place} className={styles.place} aria-hidden="true">
      <div className={styles.size}>
        <div ref={disc} className={styles.disc} />
        <span className={styles.sheen} />
      </div>
    </div>
  );
}
