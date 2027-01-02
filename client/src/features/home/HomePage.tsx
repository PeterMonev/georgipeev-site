import { use, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import type { Lang, PhotoItem } from "../../api/types";
import { Arrow } from "../../components/Arrow";
import { Embers } from "../../components/embers/Embers";
import { Reveal } from "../../components/Reveal";
import { readBiography } from "../../lib/biography";
import { formatDate } from "../../lib/dates";
import { usePageTitle } from "../../lib/usePageTitle";
import { Facts } from "../about/Facts";
import { Portrait } from "../about/Portrait";
import { useAboutData } from "../about/useAboutData";
import { ConcertRows } from "../concerts/ConcertRows";
import { Ticket } from "../concerts/Ticket";
import { useConcerts } from "../concerts/useConcerts";
import { useGallery } from "../gallery/useGallery";
import { useNews } from "../news/useNews";
import { Sleeve } from "../songs/Sleeve";
import { useSongs } from "../songs/useSongs";
import { still } from "./film/projector";
import styles from "./Home.module.css";
import { MOSAIC, mosaicOf, NO_PHOTOS, usePlaces } from "../../site/places";
import { SiteContext } from "../../site/siteContext";
import { useWords } from "../../site/useWords";
import { Show } from "./Show";

/** How much of each list the home page shows before sending people onward. */
const MORE_CONCERTS = 3;
const STORIES = 3;
const SONGS = 3;

/** The record coming to rest, behind the invitation at the end. */
const LAST_PICTURE = {
  "--wide": `url("${still("wide", 60)}")`,
  "--tall": `url("${still("tall", 45)}")`,
} as CSSProperties;

/**
 * The front door.
 *
 * It opens with a performance, and after that it is the site in small: one
 * section for each page of the menu, under the same name, each with a way to
 * the whole of it in the same place. Every section reads from the same hooks
 * the full pages use, so nothing can drift out of step with them, and a
 * section with nothing in it is not shown at all -- except the concerts, whose
 * absence is also news.
 */
export function HomePage({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const about = useAboutData();
  const concerts = useConcerts(lang);
  const news = useNews(lang);
  const gallery = useGallery(lang);
  const songs = useSongs(lang);
  usePageTitle("", lang);

  const photos = gallery.status === "ready" ? gallery.photos : NO_PHOTOS;
  const stands = usePlaces(photos, lang);
  const mosaic = mosaicOf(use(SiteContext), photos, lang);
  const [next, ...later] = concerts.status === "ready" ? concerts.concerts : [];
  const story = readBiography(about.status === "ready" ? about.about.bio : "");
  const portrait = stands("about.portrait");

  return (
    <>
      <Show lang={lang} stands={stands} />

      <div className={styles.after}>
        <Embers over="page" />

        <section className={styles.block}>
          <Head title={t("site.concerts")} to="/concerts">
            {t("home.allConcerts")}
          </Head>

          {concerts.status === "error" && (
            <p role="alert" className="alert">
              {t("other.failed")}
            </p>
          )}

          {concerts.status === "ready" && next === undefined && (
            <p className={styles.empty}>{t("concerts.empty")}</p>
          )}

          {next !== undefined && (
            <Reveal>
              <Ticket concert={next} lang={lang} heading="h3" />
            </Reveal>
          )}

          {later.length > 0 && (
            <div className={styles.later}>
              <ConcertRows concerts={later.slice(0, MORE_CONCERTS)} lang={lang} heading="h3" />
            </div>
          )}
        </section>

        {songs.status === "ready" && songs.songs.length > 0 && (
          <section className={styles.block}>
            <Head title={t("site.songs")} to="/songs">
              {t("home.allSongs")}
            </Head>
            <ul className={`${styles.three} ${styles.songs}`}>
              {songs.songs.slice(0, SONGS).map((song, i) => (
                <Reveal as="li" key={song.youTubeId} index={i}>
                  <Sleeve song={song} lang={lang} heading="h3" />
                </Reveal>
              ))}
            </ul>
          </section>
        )}

        {story.lead !== "" && (
          <section className={`paper ${styles.sheet}`}>
            <div className={styles.about} data-alone={portrait === undefined || undefined}>
              {portrait !== undefined && <Portrait photo={portrait} />}
              <div className={styles.words}>
                <h2>{t("site.about")}</h2>
                <p>{story.lead}</p>
                <Facts facts={story.facts} />
                <div>
                  <Link to="/about" className="btn">
                    {t("home.story")}
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {mosaic.length > 2 && (
          <section className={styles.block}>
            <Head title={t("site.gallery")} to="/gallery">
              {t("home.allPhotos")}
            </Head>
            <Mosaic lang={lang} photos={mosaic} />
          </section>
        )}

        {news.status === "ready" && news.stories.length > 0 && (
          <section className={styles.block}>
            <Head title={t("site.news")} to="/news">
              {t("home.allNews")}
            </Head>
            <ul className={styles.three}>
              {news.stories.slice(0, STORIES).map((story, i) => (
                <Reveal as="li" key={story.slug} index={i}>
                  <Link to={`/news/${story.slug}`} className={styles.story}>
                    <time dateTime={story.publishedAt}>{formatDate(story.publishedAt, lang)}</time>
                    <h3>{story.title}</h3>
                    <p>{story.summary}</p>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.last} style={LAST_PICTURE}>
          <Reveal>
            <h2>{t("home.invite")}</h2>
            <p>
              {t("home.inviteText")}
            </p>
            <Link to="/contact" className="btn btn-main">
              {t("site.enquire")}
            </Link>
          </Reveal>
        </section>
      </div>
    </>
  );
}

/** A section's heading, called what the page is called in the menu, and the way to it. */
function Head({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <header className={styles.head}>
      <h2>{title}</h2>
      <Link to={to}>
        {children}
        <Arrow />
      </Link>
    </header>
  );
}

/** One large photograph and a few small ones beside it: see mosaicOf. */
function Mosaic({ lang, photos }: { lang: Lang; photos: readonly PhotoItem[] }) {
  return (
    <Reveal>
      <ul className={styles.mosaic} data-few={photos.length < MOSAIC.length || undefined}>
        {photos.map((photo, i) => (
          <li key={photo.urls.small}>
            <Link
              to="/gallery"
              state={{ photo: photo.urls.small }}
              aria-label={photo.alt === "" ? (lang === "en" ? `Photograph ${i + 1}` : `Снимка ${i + 1}`) : undefined}
            >
              <img
                src={photo.urls.medium}
                srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
                sizes={i === 0 ? "(max-width: 760px) 92vw, 640px" : "(max-width: 760px) 46vw, 320px"}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
              />
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
