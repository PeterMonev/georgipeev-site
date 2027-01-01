import type { PhotoItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import styles from "./Portrait.module.css";

/**
 * The photograph beside the biography, or above it when it is a wide one.
 * Nothing is done to the picture itself: what the camera saw is what is shown.
 */
export function Portrait({ photo, isUpright }: { photo: PhotoItem; isUpright: boolean }) {
  return (
    <figure className={`${styles.portrait} ${isUpright ? styles.upright : styles.wide}`}>
      <Reveal how="open" className={styles.frame}>
        <img
          src={photo.urls.medium}
          srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
          sizes={isUpright ? "(max-width: 760px) 92vw, 36vw" : "(max-width: 1360px) 94vw, 1260px"}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          decoding="async"
          style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
        />
      </Reveal>
    </figure>
  );
}
