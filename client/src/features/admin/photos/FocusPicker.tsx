import type { KeyboardEvent, PointerEvent } from "react";
import type { Lang, PhotoUrls } from "../../../api/types";
import styles from "./PhotosAdmin.module.css";

export type Focus = { x: number; y: number };

/** The arrows move the light by a fiftieth of the picture at a time. */
const step = 0.02;

const moves: Partial<Record<string, Focus>> = {
  ArrowLeft: { x: -step, y: 0 },
  ArrowRight: { x: step, y: 0 },
  ArrowUp: { x: 0, y: -step },
  ArrowDown: { x: 0, y: step },
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Put the light where the eye should land: press, or hold and move. The crops
 * below are the ones the site makes, so what it does is visible at once.
 */
export function FocusPicker({
  lang,
  urls,
  alt,
  size,
  value,
  onChange,
}: {
  lang: Lang;
  urls: PhotoUrls;
  alt: string;
  size: { width: number; height: number };
  value: Focus;
  onChange: (focus: Focus) => void;
}) {
  const en = lang === "en";

  function point(event: PointerEvent<HTMLDivElement>) {
    // Where the finger is as a fraction of the picture, whatever size it is
    // drawn at on this screen.
    const box = event.currentTarget.getBoundingClientRect();
    onChange({
      x: clamp((event.clientX - box.left) / box.width),
      y: clamp((event.clientY - box.top) / box.height),
    });
  }

  function nudge(event: KeyboardEvent<HTMLDivElement>) {
    const by = moves[event.key];
    if (by === undefined) return;

    event.preventDefault();
    onChange({ x: clamp(value.x + by.x), y: clamp(value.y + by.y) });
  }

  // The same CSS the public site uses: object-position takes the crop's
  // centre as two percentages.
  const position = { objectPosition: `${value.x * 100}% ${value.y * 100}%` };

  return (
    <div className={styles.picker}>
      <div
        className={styles.stage}
        role="slider"
        tabIndex={0}
        aria-label={en ? "Where the eye should land" : "Къде да пада погледът"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value.x * 100)}
        aria-valuetext={`${Math.round(value.x * 100)}%, ${Math.round(value.y * 100)}%`}
        onKeyDown={nudge}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event);
        }}
      >
        <img src={urls.medium} alt={alt} width={size.width} height={size.height} draggable={false} />
        <span
          className={styles.marker}
          style={{ left: `${value.x * 100}%`, top: `${value.y * 100}%` }}
          aria-hidden="true"
        />
      </div>

      <div className={styles.crops}>
        <figure>
          <img src={urls.small} alt="" className={styles.square} style={position} />
          <figcaption>{en ? "Gallery" : "Галерия"}</figcaption>
        </figure>
        <figure>
          <img src={urls.small} alt="" className={styles.wide} style={position} />
          <figcaption>{en ? "Across a page" : "На цял ред"}</figcaption>
        </figure>
        <figure>
          <img src={urls.small} alt="" className={styles.tall} style={position} />
          <figcaption>{en ? "Phone" : "Телефон"}</figcaption>
        </figure>
      </div>
    </div>
  );
}
