import { Link } from "react-router";
import type { Lang, PhotoItem } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { usePageTitle } from "../../lib/usePageTitle";
import { useGallery } from "../gallery/useGallery";
import { Failure } from "../../components/Notice";
import { Waiting } from "../../components/Waiting";
import styles from "./About.module.css";
import { Biography } from "./Biography";
import { LinkRows } from "./LinkRows";
import { Portrait } from "./Portrait";
import { useAboutData } from "./useAboutData";

export function AboutPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const about = useAboutData();
  const gallery = useGallery(lang);
  usePageTitle(en ? "About" : "За мен", lang);

  // Both or nothing: text set at full width that jumps aside a moment later,
  // to make room for a photograph, is worse than waiting for the two together.
  // A gallery that failed is waited for no longer; the text does without it.
  const isWaiting = about.status === "loading" || gallery.status === "loading";
  const portrait = gallery.status === "ready" ? choosePortrait(gallery.photos) : undefined;
  const isUpright = portrait !== undefined && portrait.height > portrait.width;

  return (
    <section>
      <PageHead kicker={en ? "About" : "За мен"} title={en ? "Georgi Peev" : "Георги Пеев"} />

      {isWaiting && <Waiting lang={lang} />}

      {!isWaiting && about.status === "error" && (
        <Failure lang={lang}>{en ? "Could not load the biography." : "Биографията не се зареди."}</Failure>
      )}

      {!isWaiting && about.status === "ready" && (
        <>
          <div className={`${styles.life} ${isUpright ? styles.beside : ""}`}>
            {portrait !== undefined && <Portrait photo={portrait} isUpright={isUpright} />}
            <Biography text={about.about.bio} lang={lang} />
          </div>

          <LinkRows links={about.about.links} lang={lang} />

          <p className={styles.onward}>
            <Link to="/concerts" className="btn">
              {en ? "Concerts" : "Концерти"}
            </Link>
            <Link to="/contact" className="btn">
              {en ? "Booking" : "Запитване"}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

/**
 * The first upright photograph, in the order Georgi has put them in, or the
 * first of all when none is upright. A second place to upload a portrait would
 * be a second place to forget to.
 */
function choosePortrait(photos: PhotoItem[]): PhotoItem | undefined {
  return photos.find((photo) => photo.height > photo.width) ?? photos[0];
}
