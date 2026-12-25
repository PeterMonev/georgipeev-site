import { useState } from "react";
import type { Lang, SongItem } from "../../api/types";
import styles from "./Songs.module.css";

/**
 * The biggest still YouTube has, and the one it always has.
 *
 * maxresdefault exists only for videos uploaded in high definition. For the
 * rest YouTube does not answer with an error — it answers with a 42x31 grey
 * placeholder, measured here on a 2005 video — so there is nothing for an
 * onError handler to catch. What gives it away is the size, which is why the
 * card looks at the picture it got rather than trusting the address.
 */
const BEST = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
const ALWAYS = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Anything narrower than this is the placeholder, not a still. */
const PLACEHOLDER_WIDTH = 200;

/**
 * One song: a still from the video, and the player only once it is asked for.
 *
 * A YouTube iframe is about a megabyte of script before anything plays, and
 * it runs whether or not the visitor ever presses play. Ten songs on a page
 * would be ten of those on a phone, on a page that is mostly read. So the
 * card is a picture and a button until it is clicked, and only then does the
 * iframe appear — with autoplay, so the click that loaded it also starts it.
 *
 * The still comes straight from YouTube, which is where the video is anyway,
 * and the embed uses youtube-nocookie.com so nobody is followed for reading a
 * page of songs.
 */
export function VideoCard({
  song,
  lang,
  // The songs page puts these under its own h1, the home page under a section
  // heading of its own. A heading level is a position in an outline, not a
  // size, so the card is told where it sits instead of guessing.
  heading: Heading = "h2",
}: {
  song: SongItem;
  lang: Lang;
  heading?: "h2" | "h3";
}) {
  const en = lang === "en";
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState(() => BEST(song.youTubeId));

  const title = song.year === null ? song.title : `${song.title} (${song.year})`;

  return (
    <li className={styles.card}>
      <div className={styles.frame}>
        {playing ? (
          <iframe
            className={styles.player}
            src={`https://www.youtube-nocookie.com/embed/${song.youTubeId}?autoplay=1&rel=0`}
            title={song.title}
            // The set YouTube's own embed needs; nothing beyond it.
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className={styles.poster}
            onClick={() => setPlaying(true)}
            aria-label={en ? `Play ${song.title}` : `Пусни „${song.title}“`}
          >
            <img
              src={still}
              onLoad={(event) => {
                if (event.currentTarget.naturalWidth < PLACEHOLDER_WIDTH) {
                  setStill(ALWAYS(song.youTubeId));
                }
              }}
              alt=""
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
            />
            <span className={styles.play} aria-hidden="true">
              {/* A triangle in a circle: no icon font, no request. */}
              <svg viewBox="0 0 68 48" width="68" height="48">
                <path
                  className={styles.playBody}
                  d="M66.5 7.7a8.6 8.6 0 0 0-6-6C55.2 0 34 0 34 0S12.8 0 7.5 1.6a8.6 8.6 0 0 0-6 6A89.6 89.6 0 0 0 0 24a89.6 89.6 0 0 0 1.5 16.3 8.6 8.6 0 0 0 6 6C12.8 48 34 48 34 48s21.2 0 26.5-1.6a8.6 8.6 0 0 0 6-6A89.6 89.6 0 0 0 68 24a89.6 89.6 0 0 0-1.5-16.3Z"
                />
                <path d="M45 24 27 14v20Z" fill="#fff" />
              </svg>
            </span>
          </button>
        )}
      </div>

      <div className={styles.under}>
        <Heading className={styles.title}>{title}</Heading>

        {song.spotifyUrl !== null && (
          <a
            className={styles.spotify}
            href={song.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {en ? "Listen on Spotify" : "Чуй в Spotify"}
          </a>
        )}
      </div>
    </li>
  );
}
