import type { PhotoItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import styles from "./Portrait.module.css";

/** The photograph beside his story, always four by five, around what matters in it. */
export function Portrait({ photo, className }: { photo: PhotoItem; className?: string }) {
  return (
    <Reveal how="open" className={`${styles.frame} ${className ?? ""}`}>
      <img
        src={photo.urls.medium}
        srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
        sizes="(max-width: 860px) 92vw, 520px"
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        decoding="async"
        style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
      />
    </Reveal>
  );
}
