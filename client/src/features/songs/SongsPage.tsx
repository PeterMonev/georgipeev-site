import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Reveal } from "../../components/Reveal";
import { usePageTitle } from "../../lib/usePageTitle";
import { BlankSleeve } from "./BlankSleeve";
import { Sleeve } from "./Sleeve";
import styles from "./Songs.module.css";
import { useSongs } from "./useSongs";

const count = (songs: number, en: boolean) =>
  en ? `${songs} ${songs === 1 ? "song" : "songs"}` : `${songs} ${songs === 1 ? "песен" : "песни"}`;

/** The songs, as a shelf of records: see Sleeve for what one of them is. */
export function SongsPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useSongs(lang);
  usePageTitle(en ? "Songs" : "Песни", lang);

  return (
    <section>
      <PageHead
        kicker={en ? "Listen" : "Чуй"}
        title={en ? "Songs" : "Песни"}
        aside={state.status === "ready" && state.songs.length > 0 ? count(state.songs.length, en) : undefined}
      />

      {state.status === "loading" && (
        <div className={styles.shelf}>
          <p className="unseen" role="status">
            {en ? "Loading the songs…" : "Песните се зареждат…"}
          </p>
          <BlankSleeve waiting />
          <BlankSleeve waiting />
        </div>
      )}

      {state.status === "error" && (
        <div className={styles.shelf}>
          <BlankSleeve>
            <p role="alert">{en ? "The songs did not load." : "Песните не се заредиха."}</p>
            <button type="button" onClick={() => window.location.reload()}>
              {en ? "Try again" : "Опитай пак"}
            </button>
          </BlankSleeve>
        </div>
      )}

      {state.status === "ready" && state.songs.length === 0 && (
        <div className={styles.shelf}>
          <BlankSleeve>
            <p>{en ? "No songs here yet." : "Тук още няма песни."}</p>
          </BlankSleeve>
        </div>
      )}

      {state.status === "ready" && state.songs.length > 0 && (
        <ul className={styles.shelf}>
          {state.songs.map((song, index) => (
            <Reveal as="li" key={song.youTubeId} index={index % 2}>
              <Sleeve song={song} lang={lang} />
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  );
}
