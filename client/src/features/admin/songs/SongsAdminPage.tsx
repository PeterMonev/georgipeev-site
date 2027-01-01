import { useRef } from "react";
import { Link } from "react-router";
import { deleteSong, getAdminSongs, publishSong, reorderSongs } from "../../../api/adminSongs";
import type { Lang, SongAdminListItem } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { Switch } from "../ui/Switch";
import { useNotify } from "../ui/useAdmin";
import { useLoad } from "../ui/useLoad";
import { useReorder } from "../ui/useReorder";
import { useRowActions } from "../ui/useRowActions";
import { deleteQuestion } from "./deleteQuestion";
import styles from "./SongsAdmin.module.css";

export function SongsAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload, change } = useLoad(getAdminSongs);
  usePageTitle(en ? "Songs" : "Песни", lang);

  return (
    <section>
      <PageHead title={en ? "Songs" : "Песни"}>
        <Link to="/admin/songs/new" className="btn">
          <Icon name="plus" size={16} />
          {en ? "New song" : "Нова песен"}
        </Link>
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && state.data.length === 0 && (
        <Empty
          icon="songs"
          title={en ? "No songs yet" : "Още няма песни"}
          action={
            <Link to="/admin/songs/new" className="btn">
              {en ? "Add the first one" : "Добави първата"}
            </Link>
          }
        >
          {en
            ? "Copy the address of the video from YouTube; the picture comes with it."
            : "Копирай адреса на видеото от YouTube — картинката идва с него."}
        </Empty>
      )}

      {state.status === "ready" && state.data.length > 0 && (
        <SongRows lang={lang} songs={state.data} change={change} onLost={reload} />
      )}
    </section>
  );
}

function SongRows({
  lang,
  songs,
  change,
  onLost,
}: {
  lang: Lang;
  songs: SongAdminListItem[];
  change: (edit: (songs: SongAdminListItem[]) => SongAdminListItem[]) => void;
  /** The order on the screen is no longer the server's: read it again. */
  onLost: () => void;
}) {
  const en = lang === "en";
  const notify = useNotify();
  const list = useRef<HTMLUListElement>(null);

  const actions = useRowActions<SongAdminListItem>({
    lang,
    change,
    publish: publishSong,
    remove: deleteSong,
    question: (song) => deleteQuestion(song.title, lang),
  });

  const order = useReorder({
    list,
    items: songs,
    show: (next) => change(() => next),
    save: (next) => {
      reorderSongs(next.map((song) => song.id))
        .then(() => notify.ok(en ? "The order is saved." : "Редът е записан."))
        .catch(() => {
          notify.bad(en ? "The order was not saved." : "Редът не се записа.");
          onLost();
        });
    },
  });

  return (
    <>
      {songs.length > 1 && (
        <p className={styles.hint}>
          {en
            ? "Visitors see them in this order. Hold the dots on the left and drag, or use the arrows on the keyboard."
            : "В този ред ги виждат хората. Хвани точките отляво и дръпни песента на мястото ѝ."}
        </p>
      )}

      <ul ref={list} className={a.rows}>
        {songs.map((song, index) => (
          <li
            key={song.id}
            className={`${a.item} ${song.isPublished ? "" : a.draft} ${order.heldId === song.id ? styles.held : ""}`}
          >
            <div className={`${a.lead} ${styles.lead}`}>
              <button
                type="button"
                className={`${a.icon} ${styles.grip}`}
                aria-label={
                  en
                    ? `Move “${song.title}”, ${index + 1} of ${songs.length}. Use the arrow keys.`
                    : `Премести „${song.title}“, ${index + 1} от ${songs.length}. Със стрелките.`
                }
                {...order.grip(song.id)}
              >
                <Icon name="grip" />
              </button>
              {/* The same still the public page shows, so the right song is
                  recognised at a glance rather than read. */}
              <img
                src={`https://i.ytimg.com/vi/${song.youTubeId}/mqdefault.jpg`}
                alt=""
                width={320}
                height={180}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>

            <div className={a.what}>
              <Link to={`/admin/songs/${song.id}`}>{song.title}</Link>
              <p>
                {song.year !== null && <span>{song.year}</span>}
                {song.awaitsEnglish && <span className={a.waits}>{en ? "no English yet" : "без английски"}</span>}
              </p>
            </div>

            <div className={a.controls}>
              <Switch
                lang={lang}
                isOn={song.isPublished}
                onChange={(isPublished) => void actions.setPublished(song, isPublished)}
                what={song.title}
              />
              <button
                type="button"
                className={`${a.icon} ${a.iconDanger}`}
                title={en ? "Delete" : "Изтрий"}
                aria-label={en ? "Delete" : "Изтрий"}
                onClick={() => void actions.askAndRemove(song)}
              >
                <Icon name="trash" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
