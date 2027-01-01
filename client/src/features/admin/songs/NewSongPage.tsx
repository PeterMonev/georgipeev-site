import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { PageHead } from "../ui/PageHead";
import { SongForm } from "./SongForm";

export function NewSongPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  usePageTitle(en ? "New song" : "Нова песен", lang);

  return (
    <section>
      <PageHead
        back={{ to: "/admin/songs", label: en ? "Songs" : "Песни" }}
        title={en ? "New song" : "Нова песен"}
      />
      <SongForm lang={lang} />
    </section>
  );
}
