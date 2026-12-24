import { useEffect, useRef, useState } from "react";
import styles from "./Vinyl.module.css";

/**
 * The record at the top of the home page.
 *
 * It is a photograph of a real object -- a 12" record built and lit in
 * Blender, in art/vinyl.py -- and not a 3D scene running in the browser. A
 * WebGL turntable would cost a few hundred kilobytes of code and keep a
 * phone's graphics chip busy for as long as the page is open. This costs one
 * picture of about a hundred kilobytes and no code at all.
 *
 * The movement is the browser's. Seen down its own axis a record is a perfect
 * circle, so tilting it with rotateX and turning it with rotateZ is honest 3D:
 * the shape stays right at every angle. Both are transforms, which the browser
 * hands to the compositor -- no layout, no repaint, no JavaScript per frame.
 *
 * Two things the picture cannot do are done in CSS over it: the highlight,
 * which has to stay where it is while the record turns under it, and the
 * shadow the record casts.
 */
export function Vinyl() {
  const stage = useRef<HTMLDivElement>(null);
  const [turning, setTurning] = useState(false);

  useEffect(() => {
    const element = stage.current;
    if (element === null) return;

    // Turn only while the record is actually on screen. Scrolled past, the
    // animation would go on costing frames -- and battery -- for nothing.
    const watcher = new IntersectionObserver(
      ([entry]) => setTurning(entry.isIntersecting),
      { threshold: 0.05 },
    );
    watcher.observe(element);

    return () => watcher.disconnect();
  }, []);

  return (
    <div
      ref={stage}
      className={styles.stage}
      // Decoration. The page says who this is in words; a screen reader
      // reading out "a record" here would only be noise.
      aria-hidden="true"
    >
      <div className={styles.tilt}>
        <img
          className={`${styles.record} ${turning ? styles.turning : ""}`}
          src="/art/vinyl.webp"
          srcSet="/art/vinyl-small.webp 700w, /art/vinyl.webp 1400w"
          sizes="(max-width: 760px) 78vw, 46vw"
          width={1400}
          height={1400}
          alt=""
          // The hero picture: fetch it with the page, not after it, and never
          // lazily -- it is the first thing anyone sees.
          fetchPriority="high"
          decoding="async"
        />
        <span className={styles.sheen} />
      </div>
      <span className={styles.shadow} />
    </div>
  );
}
