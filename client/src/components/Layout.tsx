import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import type { Lang } from "../api/types";
import { Links } from "../features/about/Links";
import { useAboutData } from "../features/about/useAboutData";
import { useAuth } from "../features/auth/useAuth";
import styles from "./Layout.module.css";

/**
 * The frame every page sits in: brand, navigation, language switch, and the
 * page itself in a centred column. Pages know nothing about any of this.
 */
export function Layout({
  lang,
  onLang,
  children,
}: {
  lang: Lang;
  onLang: (lang: Lang) => void;
  children: ReactNode;
}) {
  const { state } = useAuth();
  const about = useAboutData();
  // The about page carries the links in its own text; repeating them a few
  // centimetres lower would read as a mistake rather than as a second chance.
  const linksBelong = useLocation().pathname !== "/about";

  useEffect(() => {
    // The page is in whichever language the switch says. A document that
    // claims Bulgarian while showing English is read out in the wrong accent
    // by a screen reader and offered for translation by the wrong browsers.
    document.documentElement.lang = lang;
  }, [lang]);
  const en = lang === "en";

  return (
    <>
      {/* The first thing the keyboard reaches: a way past six navigation
          links, on every page. Off the screen until it is focused. */}
      <a href="#main" className={styles.skip}>
        {en ? "Skip to the content" : "Към съдържанието"}
      </a>

      <header className={styles.header}>
        <div className={styles.bar}>
          <Link to="/" className={styles.brand}>
            {en ? "Georgi Peev" : "Георги Пеев"}
          </Link>

          {/* NavLink knows whether its address is the current one and sets
              aria-current="page" — the CSS keys the underline off that. */}
          <nav className={styles.nav}>
            <NavLink to="/concerts">{en ? "Concerts" : "Концерти"}</NavLink>
            <NavLink to="/news">{en ? "News" : "Новини"}</NavLink>
            <NavLink to="/songs">{en ? "Songs" : "Песни"}</NavLink>
            <NavLink to="/gallery">{en ? "Gallery" : "Галерия"}</NavLink>
            <NavLink to="/about">{en ? "About" : "За мен"}</NavLink>
            <NavLink to="/contact">{en ? "Booking" : "Запитване"}</NavLink>
            {state.status === "signedIn" && (
              <NavLink to="/admin">{en ? "Admin" : "Админ"}</NavLink>
            )}
          </nav>

          <div className={styles.lang} role="group" aria-label={en ? "Language" : "Език"}>
            <button type="button" aria-pressed={!en} onClick={() => onLang("bg")}>
              БГ
            </button>
            <button type="button" aria-pressed={en} onClick={() => onLang("en")}>
              EN
            </button>
          </div>
        </div>
      </header>

      <main id="main" className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        {/* Where to listen, on every page. Absent until Georgi has set one. */}
        {about.status === "ready" && linksBelong && (
          <Links
            links={about.about.links}
            lang={lang}
            label={en ? "Listen and follow" : "Слушай и следвай"}
          />
        )}
        <small>© {new Date().getFullYear()} Георги Пеев</small>
      </footer>
    </>
  );
}
