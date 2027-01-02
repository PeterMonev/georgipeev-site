import { useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import { deleteSong, getAdminSong } from "../../../api/adminSongs";
import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { useLoad } from "../ui/useLoad";
import { useRemove } from "../ui/useRemove";
import { deleteQuestion } from "./deleteQuestion";
import { SongForm } from "./SongForm";

export function EditSongPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const remove = useRemove(lang);
  const { state, reload, change } = useLoad(useCallback((signal: AbortSignal) => getAdminSong(id, signal), [id]));
  usePageTitle(state.status === "ready" ? state.data.title.bg : en ? "Song" : "Песен", lang);

  const back = { to: "/admin/songs", label: en ? "Songs" : "Песни" };

  switch (state.status) {
    case "loading":
      return (
        <section>
          <PageHead back={back} title={en ? "Song" : "Песен"} />
          <Skeleton lang={lang} rows={2} shape="block" />
        </section>
      );

    case "notFound":
      return (
        <section>
          <PageHead back={back} title={en ? "Song" : "Песен"} />
          <Empty icon="songs" title={en ? "There is no such song" : "Няма такава песен"}>
            {en ? "It has probably been deleted." : "Сигурно вече е изтрита."}
          </Empty>
        </section>
      );

    case "error":
      return <LoadError lang={lang} onRetry={reload} />;

    case "ready": {
      const song = state.data;

      return (
        <section>
          <PageHead back={back} title={song.title.bg}>
            <a
              href={`https://www.youtube.com/watch?v=${song.youTubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-quiet"
            >
              <Icon name="out" size={16} />
              {en ? "On YouTube" : "В YouTube"}
            </a>
            <button
              type="button"
              className="btn btn-quiet btn-danger"
              onClick={async () => {
                const isGone = await remove(deleteQuestion(song.title.bg, lang), () => deleteSong(song.id));
                if (isGone) await navigate("/admin/songs");
              }}
            >
              <Icon name="trash" size={16} />
              {en ? "Delete" : "Изтрий"}
            </button>
          </PageHead>
          {/* Keyed by id: changing the address builds a fresh form rather than
              showing the old values under the new one. */}
          <SongForm key={song.id} lang={lang} song={song} onSaved={(saved) => change(() => saved)} />
        </section>
      );
    }
  }
}
