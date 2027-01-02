import { useMemo, type CSSProperties, type SyntheticEvent } from "react";
import type { Lang, PhotoItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { arrange, NARROW, WIDE } from "./arrange";
import styles from "./Gallery.module.css";
import { useNarrow } from "./useNarrow";

/** Two digits, as on the cards beside pictures on a wall. */
const number = (index: number) => String(index + 1).padStart(2, "0");

/** Notes on the picture itself that it is here, for the stylesheet. */
const arrived = (event: SyntheticEvent<HTMLImageElement>) => event.currentTarget.setAttribute("data-here", "");

/** The photographs in their rows. What pressing one does is the page's business. */
export function Walls({
  photos,
  lang,
  onOpen,
}: {
  photos: PhotoItem[];
  lang: Lang;
  onOpen: (index: number) => void;
}) {
  const en = lang === "en";
  const narrow = useNarrow();
  const rows = useMemo(() => arrange(photos, narrow ? NARROW : WIDE), [photos, narrow]);

  return (
    // One list and not one for each row: a screen reader should hear how many
    // photographs there are, and not how they happen to be hung. A <ul> may
    // only hold its items directly, so the roles are written out.
    <div role="list" className={styles.walls}>
      {rows.map((row) => (
        <div
          key={row.photos[0].photo.urls.small}
          className={styles.row}
          data-lean={row.lean}
          data-alone={row.photos.length === 1 || undefined}
          style={{ "--sum": row.sum } as CSSProperties}
        >
          {row.photos.map(({ photo, index, ratio }, place) => (
            <div
              role="listitem"
              key={photo.urls.small}
              className={styles.place}
              style={{ "--ratio": ratio } as CSSProperties}
            >
              <Reveal how="open" index={place * 2} className={styles.curtain}>
                <button
                  type="button"
                  data-photo={index}
                  className={styles.frame}
                  onClick={() => onOpen(index)}
                  // A photograph nobody has described still needs a name to
                  // be pressed by.
                  aria-label={photo.alt === "" ? (en ? `Photograph ${index + 1}` : `Снимка ${index + 1}`) : undefined}
                >
                  <img
                    src={photo.urls.small}
                    srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
                    // Its part of the row, in a page that stops growing.
                    sizes={`min(${Math.ceil((ratio / row.sum) * 100)}vw, ${Math.ceil((ratio / row.sum) * 1280)}px)`}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    // The first wall is what the page opens with.
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : undefined}
                    decoding="async"
                    // Also when it cannot be fetched: then what it says is
                    // its description, and that has to be seen.
                    onLoad={arrived}
                    onError={arrived}
                    draggable={false}
                    style={{ transformOrigin: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
                  />
                </button>
              </Reveal>
              <p className={styles.card}>
                <span>{number(index)}</span>
                {photo.alt !== "" && <span>{photo.alt}</span>}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
