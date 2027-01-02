import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { guardHistory } from "../../lib/historyGuard";
import { clamp, wantsCalm } from "../../lib/motion";
import type { Lang, PhotoItem } from "../../api/types";
import styles from "./Lightbox.module.css";
import { useHand } from "./useHand";

/** A little longer than --t-mov, the time a picture takes to the middle. */
const TRAVEL = 640;

/**
 * One photograph, as large as the screen allows, and its neighbours.
 *
 * A native <dialog> does the hard parts for free: it sits above everything,
 * keeps the keyboard inside itself and closes on Escape. It is mounted only
 * while it is open, so opening it is mounting it.
 *
 * The previous and the next picture are always there, one screen to either
 * side. That is what the finger pulls into view, and it is also what loads
 * them before they are wanted.
 */
export function Lightbox({
  lang,
  photos,
  start,
  onClose,
}: {
  lang: Lang;
  photos: PhotoItem[];
  start: number;
  /** Told which photograph was being looked at. */
  onClose: (index: number) => void;
}) {
  const en = lang === "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  // Counts on past the last one and below the first, and is brought back to a
  // photograph only when one is needed. So in a gallery of two, the one before
  // and the one after are the same photograph but not the same place.
  const [place, setPlace] = useState(start);
  const photoAt = (at: number) => ((at % photos.length) + photos.length) % photos.length;
  const index = photoAt(place);
  const photo = photos[index];
  const single = photos.length === 1;

  // The step that is being taken while a picture is on its way to the middle,
  // and a clock in case the browser never says that it has arrived: it does
  // not when the tab is in the background, or when nothing had to move.
  const going = useRef<0 | 1 | -1>(0);
  const clock = useRef(0);
  useEffect(() => () => window.clearTimeout(clock.current), []);

  useLayoutEffect(() => {
    // Before the browser draws, and so before morph() takes its second
    // photograph: a dialog that opened later would not be in it.
    dialog.current?.showModal();
    // On the whole and not on the first button, which would otherwise light
    // up as if somebody had chosen it.
    dialog.current?.focus();
  }, []);

  useLayoutEffect(() => {
    // The new picture has taken the middle; the strip goes back under it in
    // the same moment, and nobody sees either.
    going.current = 0;
    strip.current?.style.setProperty("transition", "none");
    move(0, 0);
  }, [place]);

  // On a phone "back" puts the large photograph away; it must not take the
  // visitor out of the gallery. So opening it adds a step to the history, and
  // every way of closing it is a step back. The router is never told: for it
  // nothing has happened, the address is the same.
  const putDown = useRef(() => {});
  useEffect(() => {
    putDown.current = () => onClose(index);
  });
  useEffect(() => {
    // Where in its history the router is; it writes the number there itself,
    // and the step added below keeps it.
    const at = () => (window.history.state as { idx?: number } | null)?.idx;
    const here = at();

    // A moment later, when the page behind has its title: the browser writes
    // the title down with each step, and shows it again on the way back.
    queueMicrotask(() => {
      const state = window.history.state as { looking?: boolean } | null;
      if (!state?.looking) window.history.pushState({ ...state, looking: true }, "");
    });

    return guardHistory((event) => {
      // Somebody held the back button and chose a page further away. That is
      // for the router, and the photograph goes together with the gallery.
      if (at() !== here) return;
      event.stopImmediatePropagation();
      putDown.current();
    });
  }, []);

  // Once only: a second step back, from an impatient finger, would leave.
  const leaving = useRef(false);
  function close() {
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  }

  useEffect(() => {
    const element = dialog.current;
    if (element === null) return;

    // The wheel would scroll the page behind. Not through onWheel: React
    // listens to the wheel without the right to stop it.
    const hold = (event: WheelEvent) => {
      if (!event.ctrlKey) event.preventDefault();
    };
    element.addEventListener("wheel", hold, { passive: false });
    return () => element.removeEventListener("wheel", hold);
  }, []);

  /** Where the finger has taken it, and how much of the dark that leaves. */
  function move(x: number, y: number) {
    const style = dialog.current?.style;
    style?.setProperty("--x", `${x}px`);
    style?.setProperty("--y", `${y}px`);
    style?.setProperty("--dark", String(1 - clamp(y / 420, 0, 0.75)));
  }

  function glide(x: number, y: number) {
    strip.current?.style.removeProperty("transition");
    move(x, y);
  }

  function turn(step: 1 | -1) {
    if (single) return;
    // Asked again before the last one has arrived: that one is there now, and
    // whoever presses an arrow three times gets three photographs further.
    if (going.current !== 0) arrive();
    if (wantsCalm()) {
      setPlace((at) => at + step);
      return;
    }
    going.current = step;
    clock.current = window.setTimeout(arrive, TRAVEL);
    // The gap between two pictures is a part of the way, see the stylesheet.
    // Reading the width also makes the browser take note of where the strip is
    // now, without which there would be nothing to move from.
    glide(-step * (strip.current?.offsetWidth ?? 0) * 1.06, 0);
  }

  function arrive() {
    const step = going.current;
    window.clearTimeout(clock.current);
    if (step !== 0) flushSync(() => setPlace((at) => at + step));
  }

  useHand(dialog, {
    onMove(x, y) {
      if (going.current !== 0) return;
      strip.current?.style.setProperty("transition", "none");
      // With nothing to either side it gives a little and no more.
      move(single ? x * 0.2 : x, y);
    },
    onTurn: (step) => (single ? glide(0, 0) : turn(step)),
    onPutDown: close,
    onLetGo: () => {
      if (going.current === 0) glide(0, 0);
    },
  });

  function handleKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowRight") turn(1);
    else if (event.key === "ArrowLeft") turn(-1);
    else if (event.key === "Home") setPlace(0);
    else if (event.key === "End") setPlace(photos.length - 1);
    else if (!["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(event.key)) return;
    // All of these would otherwise also scroll the page behind.
    event.preventDefault();
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    // Beside the picture, and not on it or on a button, is the way out.
    if (!(event.target as Element).closest("button, img, figcaption")) close();
  }

  const name = photo.alt === "" ? (en ? "Photograph" : "Снимка") : photo.alt;

  return (
    <dialog
      ref={dialog}
      className={styles.lightbox}
      tabIndex={-1}
      aria-label={en ? "Photograph" : "Снимка"}
      onKeyDown={handleKey}
      onClick={handleClick}
      // Escape. Cancelled, because closing is for the page to do: the picture
      // has to travel back before the dialog can be gone.
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      // A browser may refuse to have Escape cancelled twice in a row and close
      // it by itself. Then the page has to follow.
      onClose={close}
    >
      <div className={styles.dark} aria-hidden="true">
        {/* The room takes its light from the photograph. The smallest file is
            enough, and it is already here from the wall. */}
        <img key={place} src={photo.urls.small} alt="" draggable={false} />
      </div>

      <div className={styles.window}>
        <div
          ref={strip}
          className={styles.strip}
          // Transitions of whatever is inside are heard here too.
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget) arrive();
          }}
        >
          {(single ? [0] : [-1, 0, 1]).map((side) => {
            const at = place + side;
            const shown = photos[photoAt(at)];

            return (
              <div key={at} className={styles.side} style={{ "--side": side } as CSSProperties} inert={side !== 0}>
                <img
                  data-large={side === 0 ? "" : undefined}
                  className={styles.photo}
                  src={shown.urls.large}
                  srcSet={`${shown.urls.medium} 900w, ${shown.urls.large} 1600w`}
                  sizes="100vw"
                  alt={shown.alt}
                  width={shown.width}
                  height={shown.height}
                  draggable={false}
                  style={
                    {
                      "--ratio": shown.width / shown.height,
                      // The small one stands in until the large one is here.
                      backgroundImage: `url("${shown.urls.small}")`,
                    } as CSSProperties
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.under}>
        <p className={styles.caption} aria-live="polite">
          <span className={styles.count}>
            {String(index + 1).padStart(2, "0")}
            <i> / {String(photos.length).padStart(2, "0")}</i>
          </span>
          <span className={photo.alt === "" ? "unseen" : undefined}>{name}</span>
        </p>

        {!single && (
          <div className={styles.turns}>
            <button type="button" onClick={() => turn(-1)} aria-label={en ? "Previous" : "Предишна"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 12H5m6-6.5L4.5 12l6.5 6.5" />
              </svg>
            </button>
            <button type="button" onClick={() => turn(1)} aria-label={en ? "Next" : "Следваща"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h15m-6-6.5 6.5 6.5-6.5 6.5" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <button type="button" className={styles.close} onClick={close} aria-label={en ? "Close" : "Затвори"}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </dialog>
  );
}
