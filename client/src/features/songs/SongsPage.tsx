import { usePageTitle } from "../../lib/usePageTitle";
import type { Lang } from "../../api/types";
import styles from "./Songs.module.css";
import { useSongs } from "./useSongs";
import { VideoCard } from "./VideoCard";

export function SongsPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useSongs(lang);
  usePageTitle(en ? "Songs" : "Песни", lang);

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <p className="kicker">{en ? "Songs" : "Песни"}</p>
        <h1>{en ? "Listen" : "Песните"}</h1>
      </div>

      {state.status === "loading" && <p>{en ? "Loading…" : "Зарежда се…"}</p>}

      {state.status === "error" && (
        <p role="alert" className="alert">
          {en ? "Could not load the songs." : "Песните не се заредиха."}
        </p>
      )}

      {state.status === "ready" && state.songs.length === 0 && (
        <p className={styles.empty}>
          {en ? "No songs here yet." : "Тук още няма песни."}
        </p>
      )}

      {state.status === "ready" && state.songs.length > 0 && (
        <ul className={styles.grid}>
          {state.songs.map((song) => (
            <VideoCard key={song.youTubeId} song={song} lang={lang} />
          ))}
        </ul>
      )}
    </section>
  );
}
