import { useRef, useState } from "react";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { usePageTitle } from "../../lib/usePageTitle";
import styles from "./Gallery.module.css";
import { Lightbox } from "./Lightbox";
import { morph } from "./morph";
import { useGallery } from "./useGallery";
import { Walls } from "./Walls";

const count = (photos: number, en: boolean) =>
  en ? `${photos} ${photos === 1 ? "photograph" : "photographs"}` : `${photos} ${photos === 1 ? "снимка" : "снимки"}`;

/** The photographs, as an exhibition: a wall to walk along, a picture to step up to. */
export function GalleryPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useGallery(lang);
  const photos = state.status === "ready" ? state.photos : [];
  usePageTitle(en ? "Gallery" : "Галерия", lang);

  const [open, setOpen] = useState<number | null>(null);
  const walls = useRef<HTMLDivElement>(null);

  const frameOf = (index: number) => walls.current?.querySelector<HTMLElement>(`[data-photo="${index}"]`) ?? null;
  const large = () => document.querySelector<HTMLElement>("[data-large]");

  function handleOpen(index: number) {
    morph(frameOf(index), () => setOpen(index), large);
  }

  function handleClose(index: number) {
    const frame = frameOf(index);

    morph(
      large(),
      () => setOpen(null),
      () => {
        // Only now: while the large one was open, nothing behind it could be
        // scrolled to or given the focus.
        //
        // One may have wandered far from the picture that was pressed. Going
        // back should be going back to what was last looked at.
        const box = frame?.getBoundingClientRect();
        if (box && (box.bottom < 80 || box.top > window.innerHeight - 80)) frame?.scrollIntoView({ block: "center" });
        // Its curtain may still be closed, if it was never scrolled to.
        frame?.closest("[data-reveal]")?.setAttribute("data-seen", "");
        frame?.focus({ preventScroll: true });
        return frame;
      },
    );
  }

  return (
    <section>
      <PageHead
        kicker={en ? "Photographs" : "Снимки"}
        title={en ? "Gallery" : "Галерия"}
        aside={photos.length > 0 ? count(photos.length, en) : undefined}
      />

      {state.status === "loading" && (
        <div className={styles.waiting}>
          <p className="unseen" role="status">
            {en ? "Loading the photographs…" : "Снимките се зареждат…"}
          </p>
          <span />
          <span />
          <span />
        </div>
      )}

      {state.status === "error" && (
        <div className={styles.empty}>
          <p role="alert">{en ? "The photographs did not load." : "Снимките не се заредиха."}</p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            {en ? "Try again" : "Опитай пак"}
          </button>
        </div>
      )}

      {state.status === "ready" && photos.length === 0 && (
        <div className={styles.empty}>
          <p>{en ? "The walls are still bare." : "Стените още са празни."}</p>
        </div>
      )}

      {photos.length > 0 && (
        <>
          <div ref={walls}>
            <Walls photos={photos} lang={lang} onOpen={handleOpen} />
          </div>
          {open !== null && <Lightbox lang={lang} photos={photos} start={open} onClose={handleClose} />}
        </>
      )}
    </section>
  );
}
