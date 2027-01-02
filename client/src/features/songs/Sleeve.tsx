import { useRef } from "react";
import type { Lang, SongItem } from "../../api/types";
import styles from "./Sleeve.module.css";
import { Still } from "./Still";
import { useCentred } from "./useCentred";
import { useTilt } from "./useTilt";
import { useWords } from "../../site/useWords";
import { useTurntable } from "./useTurntable";

/** The papers a cover is printed on, and how many of them there are. */
const PAPERS = ["cream", "plum", "stone"] as const;

/** The same song is always on the same paper, wherever and whenever it is shown. */
const paperOf = (id: string) => PAPERS[Array.from(id).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % PAPERS.length];

/** A short title is printed large, a long one smaller, as any printer would. */
const sizeOf = (title: string) => (title.length <= 14 ? "l" : title.length <= 30 ? "m" : "s");

/**
 * One song: a record in its sleeve.
 *
 * The record, its label and the light on the cardboard are photographs of one
 * rendered object, see art/sleeve.py. The cover is the still from the video
 * with the title set under it, and slides under that light like any print.
 *
 * A YouTube player is about a megabyte of script before anything plays, and it
 * runs whether or not the visitor ever presses play. So there is no player
 * here until somebody does: then it takes the place of the still, in exactly
 * its shape, and the record comes out and turns for as long as it is there.
 * It is youtube-nocookie.com, so nobody is followed for reading a list.
 */
export function Sleeve({
  song,
  lang,
  // A heading level is a position in an outline and not a size, so the sleeve
  // is told where it stands instead of guessing.
  heading: Heading = "h2",
}: {
  song: SongItem;
  lang: Lang;
  heading?: "h2" | "h3";
}) {
  const en = lang === "en";
  const t = useWords(lang);
  const sleeve = useCentred<HTMLElement>();
  const object = useRef<HTMLDivElement>(null);
  const { isPlaying, play, stop } = useTurntable(song.youTubeId);
  useTilt(object);

  return (
    <article ref={sleeve} className={styles.sleeve} data-playing={isPlaying || undefined}>
      <div ref={object} className={styles.object}>
        <div className={styles.cover} data-paper={paperOf(song.youTubeId)}>
          <div className={styles.picture}>
            {isPlaying ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${song.youTubeId}?autoplay=1&rel=0`}
                title={song.title}
                // The set YouTube's own embed needs; nothing beyond it.
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <Still id={song.youTubeId} />
            )}
          </div>

          <div className={styles.print}>
            <Heading className={styles.title} data-size={sizeOf(song.title)}>
              {song.title}
            </Heading>
            <p className={styles.small}>
              <span>{t("site.name")}</span>
              {song.year !== null && <span>{song.year}</span>}
            </p>
          </div>

          <span className={styles.light} aria-hidden="true" />

          {/* The whole cover can be pressed, because that is what anyone with
              a mouse or a thumb tries first. For everybody else there is a
              button with a name on it below, and one is enough. */}
          {!isPlaying && <button type="button" className={styles.press} tabIndex={-1} aria-hidden="true" onClick={play} />}
        </div>

        {/* After the cover and not before it, so that the stylesheet can move
            the record when the cover is pointed at. It lies underneath. */}
        <div className={styles.record} aria-hidden="true">
          <img className={styles.vinyl} src="/art/sleeve-record.webp" alt="" width={1100} height={1100} loading="lazy" decoding="async" draggable={false} />
          <span className={styles.turn}>
            <img className={styles.label} src="/art/sleeve-label.webp" alt="" width={550} height={550} loading="lazy" decoding="async" draggable={false} />
          </span>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={`btn ${styles.play}`}
          onClick={isPlaying ? stop : play}
          // The name of the song is part of the name of the button: read out
          // of context, ten buttons called "play" are no help to anybody.
          aria-label={
            isPlaying
              ? en ? `Stop ${song.title}` : `Спрете „${song.title}“`
              : en ? `Play ${song.title}` : `Пуснете „${song.title}“`
          }
        >
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
            <path d={isPlaying ? "M1.5 1.5h9v9h-9Z" : "M2 .8 11 6l-9 5.2Z"} fill="currentColor" />
          </svg>
          {isPlaying ? t("songs.stop") : t("songs.play")}
        </button>

        {song.spotifyUrl !== null && (
          <a className={styles.elsewhere} href={song.spotifyUrl} target="_blank" rel="noopener noreferrer">
            {t("songs.spotify")}
          </a>
        )}
      </div>
    </article>
  );
}
