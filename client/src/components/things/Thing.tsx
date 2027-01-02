import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { hasFinePointer, wantsCalm } from "../../lib/motion";
import things from "./things.json";
import styles from "./Thing.module.css";

export type ThingName = Exclude<keyof typeof things.shapes, "mirror">;

/** The ones photographed in one light only. */
const SINGLE: readonly ThingName[] = ["flutes"];

const address = (name: string, n: number) => ({
  src: `/art/things/${name}-${n}.webp`,
  srcSet: `/art/things/${name}-${n}-small.webp 520w, /art/things/${name}-${n}.webp 1040w`,
});

/**
 * A thing from his world, standing on the page: see art/things.py.
 *
 * It was photographed twice with the lamp in two places. The second picture
 * lies over the first, and how much of it is seen follows the pointer, or the
 * scrolling where there is none. So the light travels over the metal as it
 * does when one walks past, for the price of one opacity.
 *
 * It says nothing the words beside it do not, so a screen reader skips it.
 */
export function Thing({
  name,
  sizes,
  lit,
  className,
  children,
}: {
  name: ThingName;
  /** How wide it is shown, as in an <img>. */
  sizes: string;
  /** Holds the second light at this, from 0 to 1, instead of letting it travel. */
  lit?: number;
  className?: string;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLImageElement>(null);
  const [width, height] = things.shapes[name];
  const isSingle = SINGLE.includes(name);
  useTravellingLight(box, second, lit === undefined && !isSingle);

  return (
    <div
      ref={box}
      className={className === undefined ? styles.thing : `${styles.thing} ${className}`}
      style={{ "--shape": width! / height! } as CSSProperties}
      aria-hidden="true"
    >
      <img {...address(name, 1)} sizes={sizes} alt="" width={width} height={height} decoding="async" />
      {!isSingle && (
        <img
          ref={second}
          {...address(name, 2)}
          sizes={sizes}
          alt=""
          width={width}
          height={height}
          decoding="async"
          className={styles.second}
          style={lit === undefined ? undefined : { opacity: lit }}
        />
      )}
      {children}
    </div>
  );
}

function useTravellingLight(
  box: React.RefObject<HTMLElement | null>,
  second: React.RefObject<HTMLElement | null>,
  travels: boolean,
) {
  useEffect(() => {
    const here = box.current;
    const light = second.current;
    if (!travels || here === null || light === null || wantsCalm()) return;

    let asked = 0;
    let where = 0.5;
    const withPointer = hasFinePointer();

    // At most once to a frame, and the stylesheet glides from one to the next.
    function show() {
      asked = 0;
      if (!withPointer) where = here!.getBoundingClientRect().top / window.innerHeight;
      light!.style.opacity = Math.min(1, Math.max(0, where)).toFixed(2);
    }

    function follow(event: PointerEvent | Event) {
      if (event instanceof PointerEvent) where = event.clientX / window.innerWidth;
      if (asked === 0) asked = requestAnimationFrame(show);
    }

    const what = withPointer ? "pointermove" : "scroll";
    // Nothing is worked out for a thing that is not on the screen.
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry!.isIntersecting) window.addEventListener(what, follow, { passive: true });
      else window.removeEventListener(what, follow);
    });
    watcher.observe(here);

    return () => {
      watcher.disconnect();
      window.removeEventListener(what, follow);
      cancelAnimationFrame(asked);
    };
  }, [box, second, travels]);
}
