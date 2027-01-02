import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Meters } from "../../components/things/Meters";
import { Reveal } from "../../components/Reveal";
import { usePageTitle } from "../../lib/usePageTitle";
import { BlankSleeve } from "./BlankSleeve";
import { Sleeve } from "./Sleeve";
import styles from "./Songs.module.css";
import { useWords } from "../../site/useWords";
import { useSongs } from "./useSongs";
import { useIsPlaying } from "./useTurntable";

/** The songs, as a shelf of records: see Sleeve for what one of them is. */
export function SongsPage({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const state = useSongs(lang);
  const isPlaying = useIsPlaying();
  usePageTitle(t("site.songs"), lang);

  return (
    <section>
      <PageHead
        title={t("site.songs")}
        lede={t("songs.intro")}
        thing={<Meters isPlaying={isPlaying} />}
      />

      {state.status === "loading" && (
        <div className={styles.shelf}>
          <p className="unseen" role="status">
            {t("other.loading")}
          </p>
          <BlankSleeve waiting />
          <BlankSleeve waiting />
          <BlankSleeve waiting />
        </div>
      )}

      {state.status === "error" && (
        <div className={styles.shelf}>
          <BlankSleeve>
            <p role="alert">{t("other.failed")}</p>
            <button type="button" onClick={() => window.location.reload()}>
              {t("other.again")}
            </button>
          </BlankSleeve>
        </div>
      )}

      {state.status === "ready" && state.songs.length === 0 && (
        <div className={styles.shelf}>
          <BlankSleeve>
            <p>{t("songs.empty")}</p>
          </BlankSleeve>
        </div>
      )}

      {state.status === "ready" && state.songs.length > 0 && (
        <ul className={styles.shelf}>
          {state.songs.map((song, index) => (
            <Reveal as="li" key={song.youTubeId} index={index % 3}>
              <Sleeve song={song} lang={lang} />
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  );
}
