import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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
  const location = useLocation();
  const linksBelong = location.pathname !== "/about";

  // On a phone the links live behind a button. What is kept is where the menu
  // was opened, not whether it is open: following any link changes the key, so
  // the menu closes by itself and there is no effect to forget.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const isOpen = openedAt === location.key;
  const toggle = useRef<HTMLButtonElement>(null);

  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !isOpen) return;
    setOpenedAt(null);
    // The link that had the focus is gone; the button that opened it is not.
    toggle.current?.focus();
  }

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

      <header className={styles.header} onKeyDown={closeOnEscape}>
        <div className={styles.bar}>
          <Link to="/" className={styles.brand}>
            {en ? "Georgi Peev" : "Георги Пеев"}
          </Link>

          {/* NavLink knows whether its address is the current one and sets
              aria-current="page" — the CSS keys the underline off that. */}
          <nav id="menu" className={`${styles.nav} ${isOpen ? styles.open : ""}`}>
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

          <button
            ref={toggle}
            type="button"
            className={styles.toggle}
            aria-expanded={isOpen}
            aria-controls="menu"
            aria-label={en ? "Menu" : "Меню"}
            onClick={() => setOpenedAt(isOpen ? null : location.key)}
          >
            <span className={styles.lines} aria-hidden="true" />
          </button>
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
        <div className={styles.print}>
          <Link to="/privacy">{en ? "Privacy" : "Лични данни"}</Link>
          <small>© {new Date().getFullYear()} Георги Пеев</small>
        </div>
      </footer>
    </>
  );
}
