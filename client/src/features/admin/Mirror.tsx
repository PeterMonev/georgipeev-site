import { useEffect, useRef, type CSSProperties } from "react";
import type { PhotoItem } from "../../api/types";
import things from "../../components/things/things.json";
import { hasFinePointer, wantsCalm } from "../../lib/motion";
import styles from "./Mirror.module.css";

const [WIDTH, HEIGHT] = things.shapes.mirror as [number, number];
const [[left, top], [right, bottom]] = things.mirror.glass as [[number, number], [number, number]];

/** How much of the picture one bulb lights around itself, as a part of its width. */
const REACH = 0.34;
const REACH_DOWN = (REACH * WIDTH) / HEIGHT;

const percent = (part: number) => `${(part * 100).toFixed(3)}%`;

/** The piece of the lit mirror that belongs to one bulb. */
function pieceAt([x, y]: readonly number[]): CSSProperties {
  const fromLeft = x! - REACH / 2;
  const fromTop = y! - REACH_DOWN / 2;
  return {
    left: percent(fromLeft),
    top: percent(fromTop),
    width: percent(REACH),
    height: percent(REACH_DOWN),
    backgroundSize: `${percent(1 / REACH)} ${percent(1 / REACH_DOWN)}`,
    backgroundPosition: `${percent(fromLeft / (1 - REACH))} ${percent(fromTop / (1 - REACH_DOWN))}`,
  };
}

/**
 * A dressing-room mirror with ten bulbs, see mirror() in art/things.py. It was
 * photographed dark and lit, and each bulb that is on shows its own piece of
 * the lit one. Without a list all of them are on. Nothing is done to the
 * photograph in it but to stand behind glass.
 */
export function Mirror({ photo, lit, className }: { photo: PhotoItem | undefined; lit?: readonly boolean[] | undefined; className?: string | undefined }) {
  const face = useRef<HTMLImageElement>(null);
  useReflection(face);

  return (
    <div className={className === undefined ? styles.mirror : `${styles.mirror} ${className}`} style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} aria-hidden="true" data-upright>
      <div
        className={styles.glass}
        style={{ left: percent(left), top: percent(top), right: percent(1 - right), bottom: percent(1 - bottom) }}
      >
        {photo !== undefined && (
          <img
            ref={face}
            src={photo.urls.medium}
            alt=""
            width={photo.width}
            height={photo.height}
            decoding="async"
            style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
          />
        )}
      </div>
      <img className={styles.frame} src="/art/things/mirror-1.webp" alt="" width={WIDTH} height={HEIGHT} decoding="async" />
      {things.mirror.bulbs.map((bulb, i) => (
        <span key={i} className={styles.bulb} data-lit={lit === undefined || lit[i] === true || undefined} style={{ ...pieceAt(bulb), "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}

/** In a mirror one sees a little further round the corner when one moves. */
function useReflection(face: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!hasFinePointer() || wantsCalm()) return;
    let asked = 0;

    function look(event: PointerEvent) {
      if (asked !== 0) return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      asked = requestAnimationFrame(() => {
        asked = 0;
        if (face.current !== null) face.current.style.translate = `${(x * 14).toFixed(1)}px ${(y * 9).toFixed(1)}px`;
      });
    }

    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(asked);
    };
  }, [face]);
}
