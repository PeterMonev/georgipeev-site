import { useEffect, useState } from "react";
import { Link } from "react-router";
import { deleteSong, getAdminSongs, moveSong } from "../../../api/adminSongs";
import type { Lang, SongAdminListItem } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import styles from "./SongsAdmin.module.css";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; songs: SongAdminListItem[] };

export function SongsAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const [state, setState] = useState<State>({ status: "loading" });
  usePageTitle(en ? "Songs" : "Песни", lang);

  useEffect(() => {
    const controller = new AbortController();

    getAdminSongs(controller.signal)
      .then((songs) => setState({ status: "ready", songs }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({ status: "error" });
      });

    return () => controller.abort();
  }, []);

  /** Re-reads the list: the order is the server's to decide, not ours to guess. */
  async function reload() {
    try {
      setState({ status: "ready", songs: await getAdminSongs() });
    } catch {
      setState({ status: "error" });
    }
  }

  async function move(song: SongAdminListItem, up: boolean) {
    await moveSong(song.id, up);
    await reload();
  }

  async function remove(song: SongAdminListItem) {
    const sure = window.confirm(
      en
        ? `Delete "${song.title}"? This cannot be undone.`
        : `Да изтрия ли „${song.title}“? Това е безвъзвратно.`,
    );
    if (!sure) return;

    await deleteSong(song.id);
    await reload();
  }

  return (
    <section>
      <div className={a.head}>
        <div>
          <p className="kicker">{en ? "Admin" : "Админ"}</p>
          <h2>{en ? "Songs" : "Песни"}</h2>
        </div>
        <Link to="/admin/songs/new" className="btn">
          {en ? "New song" : "Нова песен"}
        </Link>
      </div>

      {state.status === "loading" && <p>{en ? "Loading…" : "Зарежда се…"}</p>}

      {state.status === "error" && (
        <p role="alert" className="alert">
          {en ? "Could not load the songs." : "Песните не се заредиха."}
        </p>
      )}

      {state.status === "ready" && state.songs.length === 0 && (
        <p className={styles.empty}>
          {en ? "No songs yet." : "Още няма песни."}
        </p>
      )}

      {state.status === "ready" && state.songs.length > 0 && (
        <ul className={styles.list}>
          {state.songs.map((song, index) => (
            <li key={song.id} className={styles.row}>
              {/* The same still the public page shows, so the right song is
                  recognised at a glance rather than read off an id. */}
              <img
                className={styles.thumb}
                src={`https://i.ytimg.com/vi/${song.youTubeId}/default.jpg`}
                alt=""
                width={120}
                height={90}
                loading="lazy"
                decoding="async"
              />

              <div className={styles.what}>
                <Link to={`/admin/songs/${song.id}`}>{song.title}</Link>
                <p>
                  {song.year !== null && <>{song.year} · </>}
                  {song.isPublished
                    ? en ? "Published" : "Публикувана"
                    : en ? "Draft" : "Чернова"}
                </p>
              </div>

              <div className={styles.order}>
                <button
                  type="button"
                  onClick={() => void move(song, true)}
                  disabled={index === 0}
                  aria-label={en ? "Move up" : "Нагоре"}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => void move(song, false)}
                  disabled={index === state.songs.length - 1}
                  aria-label={en ? "Move down" : "Надолу"}
                >
                  ↓
                </button>
              </div>

              <button
                type="button"
                className={styles.delete}
                onClick={() => void remove(song)}
              >
                {en ? "Delete" : "Изтрий"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
