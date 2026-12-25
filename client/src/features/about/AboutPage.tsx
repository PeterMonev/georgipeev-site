import { usePageTitle } from "../../lib/usePageTitle";
import type { Lang } from "../../api/types";
import { useGallery } from "../gallery/useGallery";
import styles from "./About.module.css";
import { Links } from "./Links";
import { useAboutData } from "./useAboutData";

export function AboutPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useAboutData();
  const gallery = useGallery(lang);
  usePageTitle(en ? "About" : "За мен", lang);

  // The portrait is simply the first picture in the gallery — the one Georgi
  // has already put first. A second place to upload a photograph would be a
  // second place to forget to.
  const portrait = gallery.status === "ready" ? gallery.photos[0] : undefined;

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <p className="kicker">{en ? "About" : "За мен"}</p>
        <h1>{en ? "Georgi Peev" : "Георги Пеев"}</h1>
      </div>

      {state.status === "loading" && <p>{en ? "Loading…" : "Зарежда се…"}</p>}

      {state.status === "error" && (
        <p role="alert" className="alert">
          {en ? "Could not load the biography." : "Биографията не се зареди."}
        </p>
      )}

      {state.status === "ready" && (
        <div className={portrait === undefined ? styles.alone : styles.columns}>
          <article className={styles.bio}>
            {state.about.bio === "" ? (
              <p className={styles.empty}>
                {en ? "Nothing written here yet." : "Тук още не е писано нищо."}
              </p>
            ) : (
              // Blank lines separate paragraphs, the way the text is typed in
              // the admin. Rendering it as HTML would mean trusting a field
              // with the page it is shown on; this cannot be anything but text.
              toParagraphs(state.about.bio).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))
            )}

            <Links links={state.about.links} lang={lang} />
          </article>

          {portrait !== undefined && (
            <figure className={styles.portrait}>
              <img
                src={portrait.urls.medium}
                srcSet={`${portrait.urls.medium} 900w, ${portrait.urls.large} 1600w`}
                sizes="(max-width: 760px) 92vw, 38vw"
                alt={portrait.alt}
                width={portrait.width}
                height={portrait.height}
                loading="lazy"
                decoding="async"
                style={{
                  objectPosition: `${portrait.focusX * 100}% ${portrait.focusY * 100}%`,
                }}
              />
            </figure>
          )}
        </div>
      )}
    </section>
  );
}

/** Splits on blank lines and drops the empty pieces a stray newline leaves. */
function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");
}
