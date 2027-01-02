import { Link } from "react-router";
import type { Lang } from "../api/types";
import { Reveal } from "../components/Reveal";
import { Title } from "../components/Title";
import { usePageTitle } from "../lib/usePageTitle";
import styles from "./NotFoundPage.module.css";

/**
 * The page for an address that is not a page.
 *
 * Whoever followed an old link is not left at a dead end: there is a way home
 * and two more worth taking. The server answers 404 for these addresses either
 * way; this is what a person sees. The picture is art/silence.py.
 */
export function NotFoundPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  usePageTitle(en ? "Page not found" : "Страницата я няма", lang);

  return (
    <section className={styles.page}>
      <div className={styles.words}>
        <p className="kicker">404 · {en ? "Page not found" : "Страницата я няма"}</p>
        <Title className={styles.title}>{en ? "Nothing is recorded here" : "Тук няма запис"}</Title>
        <Reveal index={2}>
          <p className={styles.lede}>
            {en
              ? "The needle has run past the last song, and there is only silence under it."
              : "Иглата е подминала последната песен и под нея има само тишина."}
          </p>
          <p className={styles.why}>
            {en
              ? "The address is wrong, or the page has moved since the link was made."
              : "Адресът е сгрешен или страницата се е преместила, откакто връзката е направена."}
          </p>
        </Reveal>
        <Reveal index={3} className={styles.ways}>
          <Link to="/" className="btn">
            {en ? "To the home page" : "Към началото"}
          </Link>
          <Link to="/songs" className="btn">
            {en ? "Songs" : "Песни"}
          </Link>
          <Link to="/concerts" className="btn">
            {en ? "Concerts" : "Концерти"}
          </Link>
        </Reveal>
      </div>

      <Reveal how="open" className={styles.picture}>
        {/* The words beside it have already said what it shows. */}
        <img
          src="/art/silence.webp"
          srcSet="/art/silence-small.webp 750w, /art/silence.webp 1500w"
          sizes="(max-width: 860px) 94vw, 52vw"
          width={1500}
          height={1200}
          alt=""
          decoding="async"
        />
      </Reveal>
    </section>
  );
}
