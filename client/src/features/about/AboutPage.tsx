import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { Failure } from "../../components/Notice";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { Waiting } from "../../components/Waiting";
import { readBiography } from "../../lib/biography";
import { usePageTitle } from "../../lib/usePageTitle";
import { useGallery } from "../gallery/useGallery";
import styles from "./About.module.css";
import { Biography } from "./Biography";
import { Facts } from "./Facts";
import { Links } from "./Links";
import { choosePortrait } from "./choosePortrait";
import { Portrait } from "./Portrait";
import { useAboutData } from "./useAboutData";

/** Who he is: in one breath beside his photograph, and then the whole of it on paper. */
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
  const story = readBiography(about.status === "ready" ? about.about.bio : "");
  const links = about.status === "ready" ? about.about.links : [];

  return (
    <article>
      <div className={styles.top} data-alone={(!isWaiting && portrait === undefined) || undefined}>
        <div className={styles.words}>
          <Title className={styles.name}>{en ? "Georgi Peev" : "Георги Пеев"}</Title>

          {isWaiting && <Waiting lang={lang} />}

          {!isWaiting && about.status === "error" && (
            <Failure lang={lang}>{en ? "Could not load the biography." : "Биографията не се зареди."}</Failure>
          )}

          {!isWaiting && about.status === "ready" && (
            <>
              <Reveal as="p" index={2} className={styles.lead}>
                {story.lead || (en ? "Nothing written here yet." : "Тук още не е писано нищо.")}
              </Reveal>
              <Reveal index={3}>
                <Facts facts={story.facts} />
              </Reveal>
              <Reveal index={4} className={styles.onward}>
                <Link to="/songs" className="btn btn-main">
                  {en ? "Listen to the songs" : "Чуйте песните"}
                </Link>
                <Link to="/contact" className="btn">
                  {en ? "Booking" : "Запитване"}
                </Link>
              </Reveal>
            </>
          )}
        </div>

        {!isWaiting && portrait !== undefined && <Portrait photo={portrait} />}
      </div>

      {!isWaiting && story.chapters.length > 0 && (
        <div className={`paper ${styles.sheet}`}>
          <Biography chapters={story.chapters} />
          {links.length > 0 && (
            <div className={styles.elsewhere}>
              <h2 id="elsewhere">{en ? "Listen and follow" : "Слушайте и следвайте"}</h2>
              <Links links={links} labelledBy="elsewhere" />
            </div>
          )}
        </div>
      )}
    </article>
  );
}
