import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { SongForm } from "./SongForm";

export function NewSongPage({ lang }: { lang: Lang }) {
  usePageTitle(lang === "en" ? "New song" : "Нова песен", lang);

  return (
    <section>
      <div className={a.head}>
        <div>
          <p className="kicker">{lang === "en" ? "Songs" : "Песни"}</p>
          <h2>{lang === "en" ? "New song" : "Нова песен"}</h2>
        </div>
      </div>
      <SongForm lang={lang} />
    </section>
  );
}
