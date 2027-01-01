import { Link, useParams } from "react-router";
import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { SongForm } from "./SongForm";
import { useAdminSong } from "./useAdminSong";

export function EditSongPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id } = useParams<{ id: string }>();
  const state = useAdminSong(id);
  usePageTitle(en ? "Edit song" : "Редакция на песен", lang);

  switch (state.status) {
    case "loading":
      return <p>{en ? "Loading…" : "Зарежда се…"}</p>;

    case "notFound":
      return (
        <p>
          {en ? "There is no such song." : "Няма такава песен."}{" "}
          <Link to="/admin/songs">{en ? "Back to the list" : "Към списъка"}</Link>
        </p>
      );

    case "error":
      return <p role="alert">{en ? "Could not load the song." : "Песента не се зареди."}</p>;

    case "ready":
      return (
        <section>
          <div className={a.head}>
            <div>
              <p className="kicker">{en ? "Songs" : "Песни"}</p>
              <h2>{en ? "Edit song" : "Редакция на песен"}</h2>
            </div>
          </div>
          {/* Keyed by id: changing the address builds a fresh form rather than
              showing the old values under the new one. */}
          <SongForm key={state.song.id} lang={lang} song={state.song} />
        </section>
      );
  }
}
