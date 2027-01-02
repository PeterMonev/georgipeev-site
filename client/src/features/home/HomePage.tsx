import { useRef, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { Link } from "react-router";
import type { Lang, PhotoItem } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { formatDate, formatWhenParts } from "../../lib/dates";
import { clamp } from "../../lib/motion";
import { usePageTitle } from "../../lib/usePageTitle";
import { useScrolled } from "../../lib/useScrolled";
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
const PHOTOS = 9;
const SONGS = 6;

/** The record coming to rest, behind the invitation at the end. */
const LAST_PICTURE = {
  "--wide": `url("${still("wide", 60)}")`,
  "--tall": `url("${still("tall", 45)}")`,
} as CSSProperties;

/**
 * The front door.
 *
 * It opens with a performance and then answers the three questions anyone
 * arriving has: where can I hear him, what does he sound like, what does he
 * look like. Every section reads from the same hooks the full pages use, so
 * nothing can drift out of step with them, and a section with nothing in it
 * is not shown at all -- except the concerts, whose absence is also news.
 */
export function HomePage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const concerts = useConcerts(lang);
  const news = useNews(lang);
  const gallery = useGallery(lang);
  const songs = useSongs(lang);
  usePageTitle("", lang);

  const dates = concerts.status === "ready" ? concerts.concerts : [];
  const photos = gallery.status === "ready" ? gallery.photos : [];
  const [next, ...later] = dates;

  return (
    <>
      <Show lang={lang} photos={photos} concert={next ?? null} />

      <div className={styles.after}>
        <section className={styles.block}>
          <Head kicker={en ? "Live" : "На живо"} title={en ? "Next on stage" : "Следващи участия"} to="/concerts" more={en ? "All dates" : "Всички дати"} />

          {concerts.status === "error" && (
            <p role="alert" className="alert">
              {en ? "Could not load concerts." : "Концертите не се заредиха."}
            </p>
          )}

          {concerts.status === "ready" && next === undefined && (
            <p className={styles.empty}>{en ? "No dates announced yet." : "Още няма обявени дати."}</p>
          )}

          {next !== undefined && (
            <Reveal className={styles.ticket}>
              <Ticket concert={next} lang={lang} heading="h3" />
            </Reveal>
          )}

          {later.length > 0 && (
            <ul className={styles.dates}>
              {later.slice(0, MORE_CONCERTS).map((concert, i) => {
                const when = formatWhenParts(concert.startsAt, lang);

                return (
                  <Reveal as="li" key={concert.slug} index={i}>
                    <Link to={`/concerts/${concert.slug}`}>
                      <time dateTime={concert.startsAt}>
                        {when.day} <span>{when.month}</span>
                      </time>
                      <strong>{concert.venue}</strong>
                      <span className={styles.city}>
                        {concert.city} · {when.time}
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </section>

        {songs.status === "ready" && songs.songs.length > 0 && (
          <section className={`${styles.block} ${styles.wide}`}>
            <Head kicker={en ? "Songs" : "Песни"} title={en ? "Put one on" : "Пусни една"} to="/songs" more={en ? "All songs" : "Всички песни"} />
            <ul className={styles.shelf}>
              {songs.songs.slice(0, SONGS).map((song, i) => (
                <Reveal as="li" key={song.youTubeId} index={i}>
                  <Sleeve song={song} lang={lang} heading="h3" />
                </Reveal>
              ))}
            </ul>
          </section>
        )}

        {photos.length > 2 && (
          <Strip
            lang={lang}
            photos={photos.slice(0, PHOTOS)}
            head={<Head kicker={en ? "Gallery" : "Галерия"} title={en ? "From the stage" : "От сцената"} to="/gallery" more={en ? "All photographs" : "Всички снимки"} />}
          />
        )}

        {news.status === "ready" && news.stories.length > 0 && (
          <section className={styles.block}>
            <Head kicker={en ? "News" : "Новини"} title={en ? "Lately" : "Напоследък"} to="/news" more={en ? "All news" : "Всички новини"} />
            <ul className={styles.stories}>
              {news.stories.slice(0, STORIES).map((story, i) => (
                <Reveal as="li" key={story.slug} index={i}>
                  <Link to={`/news/${story.slug}`}>
                    <time className="kicker" dateTime={story.publishedAt}>
                      {formatDate(story.publishedAt, lang)}
                    </time>
                    <h3>{story.title}</h3>
                    <p>{story.summary}</p>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.last} style={LAST_PICTURE}>
          <div>
            <p className="kicker">{en ? "Booking" : "Запитване"}</p>
            <Title as="h2">{en ? "An evening with him" : "Вечер с него"}</Title>
            <Reveal as="p" index={2}>
              {en
                ? "A concert, a celebration, a stage of your own: say when and where, and he will write back."
                : "Концерт, празник, твоя сцена: кажи кога и къде, и той ще ти отговори."}
            </Reveal>
            <Reveal index={3}>
              <Link to="/contact" className="btn">
                {en ? "Write to Georgi" : "Пиши на Георги"}
              </Link>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  );
}

/** A section's heading, with the way to the rest of it. */
function Head({ kicker, title, to, more }: { kicker: string; title: string; to: string; more: string }) {
  return (
    <header className={styles.head}>
      <div>
        <p className="kicker">{kicker}</p>
        <Title as="h2">{title}</Title>
      </div>
      <Link to={to} className={styles.more}>
        {more}
      </Link>
    </header>
  );
}

/**
 * Photographs going past sideways as the page is scrolled down.
 *
 * With a mouse the strip is moved by the page: the section stands still and
 * the pictures pass. Under a thumb it is an ordinary strip that can be swiped,
 * because there sideways is a direction a hand already knows. The stylesheet
 * decides which; this only reports how far along the section is.
 */
function Strip({ lang, photos, head }: { lang: Lang; photos: readonly PhotoItem[]; head: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const strip = useRef<HTMLUListElement>(null);

  useScrolled(
    section,
    (progress, element) => {
      const beyond = (strip.current?.scrollWidth ?? 0) - window.innerWidth;
      element.style.setProperty("--along", `${(-Math.max(0, beyond) * progress).toFixed(1)}px`);
    },
    "pinned",
  );

  /**
   * With the Tab key a photograph can be reached that has not passed yet. The
   * browser cannot bring it in, because it is the page that moves the strip,
   * so the page is taken to where that photograph is in the middle.
   */
  function handleFocus(event: FocusEvent<HTMLUListElement>) {
    const list = event.currentTarget;
    const photo = event.target.closest("li");
    if (photo === null || section.current === null || getComputedStyle(list).transform === "none") return;
    if (!event.target.matches(":focus-visible")) return;

    const { left, width } = photo.getBoundingClientRect();
    const middle = left - list.getBoundingClientRect().left + width / 2 - window.innerWidth / 2;
    const progress = clamp(middle / Math.max(1, list.scrollWidth - window.innerWidth));
    const { top, height } = section.current.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + top + progress * (height - window.innerHeight) });
  }

  return (
    <section ref={section} className={styles.passing}>
      <div className={styles.window}>
        <div className={styles.block}>{head}</div>
        <ul ref={strip} className={styles.strip} onFocus={handleFocus}>
          {photos.map((photo, i) => (
            <li key={photo.urls.small} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
              <Link
                to="/gallery"
                state={{ photo: photo.urls.small }}
                aria-label={photo.alt === "" ? (lang === "en" ? `Photograph ${i + 1}` : `Снимка ${i + 1}`) : undefined}
              >
                <img
                  src={photo.urls.medium}
                  srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
                  sizes={`${Math.round((photo.width / photo.height) * 52)}vh`}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  // The first few are in sight as soon as the section is; the
                  // rest can wait until they are nearly there.
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                  style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
