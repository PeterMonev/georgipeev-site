import { Link } from "react-router";
import type { Lang } from "../api/types";
import { Reveal } from "../components/Reveal";
import { Title } from "../components/Title";
import { usePageTitle } from "../lib/usePageTitle";
import { useWords } from "../site/useWords";
import styles from "./NotFoundPage.module.css";

/**
 * The page for an address that is not a page.
 *
 * Whoever followed an old link is not left at a dead end: there is a way home
 * and two more worth taking. The server answers 404 for these addresses either
 * way; this is what a person sees. The picture is art/silence.py.
 */
export function NotFoundPage({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  usePageTitle(t("other.missing"), lang);

  return (
    <section className={styles.page}>
      <div>
        <p className="kicker">404 · {t("other.missing")}</p>
        <Title className={styles.title}>{t("other.missingTitle")}</Title>
        <Reveal index={2}>
          <p className={styles.lede}>
            {t("other.missingLine")}
          </p>
          <p className={styles.why}>
            {t("other.missingWhy")}
          </p>
        </Reveal>
        <Reveal index={3} className={styles.ways}>
          <Link to="/" className="btn">
            {t("other.toStart")}
          </Link>
          <Link to="/songs" className="btn">
            {t("site.songs")}
          </Link>
          <Link to="/concerts" className="btn">
            {t("site.concerts")}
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
