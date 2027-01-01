import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type TouchEvent } from "react";
import type { Lang, PhotoItem } from "../../api/types";
import styles from "./Gallery.module.css";

/** How far a finger has to travel, in pixels, before it means "the next one". */
const SWIPE = 48;

/**
 * The full-size view. A native <dialog> does the hard parts for free: it
 * sits above everything, traps keyboard focus inside itself, closes on
 * Escape, and gives us a backdrop to click. No library, no z-index wars.
 */
export function Lightbox({
  lang,
  photos,
  index,
  onClose,
  onStep,
}: {
  lang: Lang;
  photos: PhotoItem[];
  /** Which photo is open, or null for closed. */
  index: number | null;
  onClose: () => void;
  onStep: (delta: 1 | -1) => void;
}) {
  const en = lang === "en";
  const dialog = useRef<HTMLDialogElement>(null);

  // React renders the element; only the browser can open it as a modal.
  useEffect(() => {
    const element = dialog.current;
    if (element === null) return;

    if (index !== null && !element.open) element.showModal();
    if (index === null && element.open) element.close();
  }, [index]);

  const photo = index === null ? null : photos[index];

  // Where the finger came down. A ref: nothing on screen depends on it.
  const touch = useRef<{ x: number; y: number } | null>(null);

  function handleTouchStart(event: TouchEvent<HTMLDialogElement>) {
    // Two fingers are a pinch, and a pinch is for looking closer.
    const finger = event.touches[0];
    touch.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDialogElement>) {
    if (touch.current === null) return;

    const dx = event.changedTouches[0].clientX - touch.current.x;
    const dy = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;

    // Plainly sideways, or it was not meant.
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    onStep(dx < 0 ? 1 : -1);
  }

  function handleKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowRight") onStep(1);
    if (event.key === "ArrowLeft") onStep(-1);
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    // A click on the dialog itself — not on its children — is the backdrop.
    if (event.target === event.currentTarget) onClose();
  }

  return (
    // onClose fires for Escape too, so the React state follows the browser.
    <dialog
      ref={dialog}
      className={styles.lightbox}
      onClose={onClose}
      onKeyDown={handleKey}
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label={en ? "Picture" : "Снимка"}
    >
      {photo && (
        <figure className={styles.figure}>
          <img
            src={photo.urls.large}
            srcSet={`${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
            sizes="100vw"
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
          />
          {photo.alt && <figcaption>{photo.alt}</figcaption>}
        </figure>
      )}

      <button
        type="button"
        className={`${styles.nav} ${styles.prev}`}
        onClick={() => onStep(-1)}
        aria-label={en ? "Previous" : "Предишна"}
      >
        ←
      </button>
      <button
        type="button"
        className={`${styles.nav} ${styles.next}`}
        onClick={() => onStep(1)}
        aria-label={en ? "Next" : "Следваща"}
      >
        →
      </button>
      <button
        type="button"
        className={styles.close}
        onClick={onClose}
        aria-label={en ? "Close" : "Затвори"}
      >
        ×
      </button>
    </dialog>
  );
}
