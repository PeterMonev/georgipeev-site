import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { formatDate, formatWhenParts } from "../../lib/dates";
import { usePageTitle } from "../../lib/usePageTitle";
import { useConcerts } from "../concerts/useConcerts";
import { useGallery } from "../gallery/useGallery";
import { useNews } from "../news/useNews";
import songStyles from "../songs/Songs.module.css";
import { useSongs } from "../songs/useSongs";
import { VideoCard } from "../songs/VideoCard";
import styles from "./Home.module.css";
import { Vinyl } from "./Vinyl";

/** How much of each list the home page shows before sending people onward. */
const CONCERTS = 3;
const STORIES = 2;
const PHOTOS = 6;
const SONGS = 2;

/**
 * The front door.
 *
 * It answers the three questions anyone arriving has -- who is this, where can
 * I hear him, what does he look like -- and then hands over to the pages that
 * hold the full lists. Every section here reads from the same hooks those
 * pages use, so nothing can drift out of step with them.
 */
export function HomePage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const concerts = useConcerts(lang);
  const news = useNews(lang);
  const gallery = useGallery(lang);
  const songs = useSongs(lang);
  usePageTitle("", lang);

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.words}>
          <p className="kicker">{en ? "Singer" : "Певец"}</p>
          <h1 className={styles.name}>{en ? "Georgi Peev" : "Георги Пеев"}</h1>
          <p className={styles.lede}>
            {en
              ? "Songs on a stage, a band behind them, and a voice you remember afterwards."
              : "Песни на сцена, живи музиканти зад тях и глас, който се помни после."}
          </p>

          <div className={styles.actions}>
            <Link to="/concerts" className="btn">
              {en ? "Upcoming concerts" : "Предстоящи участия"}
            </Link>
            <Link to="/gallery" className={styles.quiet}>
              {en ? "Photographs" : "Снимки"}
            </Link>
          </div>
        </div>

        <Vinyl />
      </section>

      {/* Concerts first: it is the one thing on the site that expires. */}
      <section className={styles.block}>
        <div className={styles.head}>
          <p className="kicker">{en ? "Live" : "На живо"}</p>
          <h2>{en ? "Next on stage" : "Следващи участия"}</h2>
          <Link to="/concerts" className={styles.more}>
            {en ? "All dates" : "Всички дати"}
          </Link>
        </div>

        {concerts.status === "error" && (
          <p role="alert" className="alert">
            {en ? "Could not load concerts." : "Концертите не се заредиха."}
          </p>
        )}

        {concerts.status === "ready" && concerts.concerts.length === 0 && (
          <p className={styles.empty}>
            {en ? "No dates announced yet." : "Още няма обявени дати."}
          </p>
        )}

        {concerts.status === "ready" && concerts.concerts.length > 0 && (
          <ul className={styles.gigs}>
            {concerts.concerts.slice(0, CONCERTS).map((concert) => {
              const when = formatWhenParts(concert.startsAt, lang);

              return (
                <li key={concert.slug}>
                  <Link to={`/concerts/${concert.slug}`} className={styles.gig}>
                    <time dateTime={concert.startsAt} className={styles.when}>
                      <span className={styles.day}>{when.day}</span>
                      <span className={styles.month}>{when.month}</span>
                    </time>
                    <span className={styles.where}>
                      <strong>{concert.venue}</strong>
                      <span>
                        {concert.city} · {when.time}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Songs before news: someone who has just heard the name wants to hear
          the voice, not read about it. The cards are the same ones the songs
          page uses, so they cost a picture each and no player until clicked. */}
      {songs.status === "ready" && songs.songs.length > 0 && (
        <section className={styles.block}>
          <div className={styles.head}>
            <p className="kicker">{en ? "Songs" : "Песни"}</p>
            <h2>{en ? "Listen" : "Чуй"}</h2>
            <Link to="/songs" className={styles.more}>
              {en ? "All songs" : "Всички песни"}
            </Link>
          </div>

          <ul className={songStyles.grid}>
            {songs.songs.slice(0, SONGS).map((song) => (
              <VideoCard key={song.youTubeId} song={song} lang={lang} heading="h3" />
            ))}
          </ul>
        </section>
      )}

      {news.status === "ready" && news.stories.length > 0 && (
        <section className={styles.block}>
          <div className={styles.head}>
            <p className="kicker">{en ? "News" : "Новини"}</p>
            <h2>{en ? "Latest" : "Последно"}</h2>
            <Link to="/news" className={styles.more}>
              {en ? "All news" : "Всички новини"}
            </Link>
          </div>

          <ul className={styles.stories}>
            {news.stories.slice(0, STORIES).map((story) => (
              <li key={story.slug}>
                <Link to={`/news/${story.slug}`} className={styles.story}>
                  <time dateTime={story.publishedAt}>
                    {formatDate(story.publishedAt, lang)}
                  </time>
                  <h3>{story.title}</h3>
                  <p>{story.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {gallery.status === "ready" && gallery.photos.length > 0 && (
        <section className={styles.block}>
          <div className={styles.head}>
            <p className="kicker">{en ? "Gallery" : "Галерия"}</p>
            <h2>{en ? "On stage" : "От сцената"}</h2>
            <Link to="/gallery" className={styles.more}>
              {en ? "All photographs" : "Всички снимки"}
            </Link>
          </div>

          <ul className={styles.strip}>
            {gallery.photos.slice(0, PHOTOS).map((photo) => (
              <li key={photo.urls.small}>
                <Link to="/gallery">
                  <img
                    src={photo.urls.small}
                    srcSet={`${photo.urls.small} 400w, ${photo.urls.medium} 900w`}
                    sizes="(max-width: 760px) 44vw, 15vw"
                    alt={photo.alt}
                    // The real pixel size, so the row keeps its place while
                    // the pictures are still arriving and nothing jumps.
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    style={{
                      objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%`,
                    }}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
