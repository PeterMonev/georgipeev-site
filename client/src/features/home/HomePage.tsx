import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import type { Lang, PhotoItem } from "../../api/types";
import { Arrow } from "../../components/Arrow";
import { Embers } from "../../components/embers/Embers";
import { Reveal } from "../../components/Reveal";
import { readBiography } from "../../lib/biography";
import { formatDate } from "../../lib/dates";
import { usePageTitle } from "../../lib/usePageTitle";
import { Facts } from "../about/Facts";
import { choosePortrait } from "../about/choosePortrait";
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
import { Show } from "./Show";

/** How much of each list the home page shows before sending people onward. */
const MORE_CONCERTS = 3;
const STORIES = 3;
const PHOTOS = 5;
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
  const en = lang === "en";
  const about = useAboutData();
  const concerts = useConcerts(lang);
  const news = useNews(lang);
  const gallery = useGallery(lang);
  const songs = useSongs(lang);
  usePageTitle("", lang);

  const photos = gallery.status === "ready" ? gallery.photos : [];
  const [next, ...later] = concerts.status === "ready" ? concerts.concerts : [];
  const story = readBiography(about.status === "ready" ? about.about.bio : "");
  const portrait = choosePortrait(photos);

  return (
    <>
      <Show lang={lang} photos={photos} />

      <div className={styles.after}>
        <Embers over="page" />

        <section className={styles.block}>
          <Head title={en ? "Concerts" : "Концерти"} to="/concerts">
            {en ? "All concerts" : "Всички концерти"}
          </Head>

          {concerts.status === "error" && (
            <p role="alert" className="alert">
              {en ? "Could not load concerts." : "Концертите не се заредиха."}
            </p>
          )}

          {concerts.status === "ready" && next === undefined && (
            <p className={styles.empty}>{en ? "No dates announced yet." : "Още няма обявени дати."}</p>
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
            <Head title={en ? "Songs" : "Песни"} to="/songs">
              {en ? "All songs" : "Всички песни"}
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
                <h2>{en ? "About" : "За мен"}</h2>
                <p>{story.lead}</p>
                <Facts facts={story.facts} />
                <div>
                  <Link to="/about" className="btn">
                    {en ? "The whole story" : "Цялата история"}
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {photos.length > 2 && (
          <section className={styles.block}>
            <Head title={en ? "Gallery" : "Галерия"} to="/gallery">
              {en ? "All photographs" : "Всички снимки"}
            </Head>
            <Mosaic lang={lang} photos={photos} />
          </section>
        )}

        {news.status === "ready" && news.stories.length > 0 && (
          <section className={styles.block}>
            <Head title={en ? "News" : "Новини"} to="/news">
              {en ? "All news" : "Всички новини"}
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
            <h2>{en ? "An evening with Georgi" : "Вечер с Георги"}</h2>
            <p>
              {en
                ? "A concert, a celebration or a company evening: write when and where, and Georgi will answer."
                : "Концерт, празник или фирмена вечер: напишете кога и къде, и Георги ще ви отговори."}
            </p>
            <Link to="/contact" className="btn btn-main">
              {en ? "Send an enquiry" : "Изпратете запитване"}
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

/**
 * One large photograph and a few small ones beside it. They are cut to one
 * shape here, so the ones that already have it go first; in the gallery
 * itself every one of them is whole.
 */
function Mosaic({ lang, photos }: { lang: Lang; photos: readonly PhotoItem[] }) {
  const lying = photos.filter((photo) => photo.width > photo.height);
  const chosen = [...lying, ...photos.filter((photo) => !lying.includes(photo))];
  const shown = chosen.slice(0, photos.length < PHOTOS ? 3 : PHOTOS);

  return (
    <Reveal>
      <ul className={styles.mosaic} data-few={shown.length < PHOTOS || undefined}>
        {shown.map((photo, i) => (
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
