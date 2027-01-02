import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import type { Lang } from "../api/types";
import { Links } from "../features/about/Links";
import { useAboutData } from "../features/about/useAboutData";
import { useAuth } from "../features/auth/useAuth";
import { Embers } from "./embers/Embers";
import styles from "./Layout.module.css";
import { ToTop } from "./ToTop";

/** The public pages: who he is, where he sings, and what there is to hear and see. */
const PAGES = [
  { to: "/about", bg: "За мен", en: "About" },
  { to: "/concerts", bg: "Концерти", en: "Concerts" },
  { to: "/songs", bg: "Песни", en: "Songs" },
  { to: "/gallery", bg: "Галерия", en: "Gallery" },
  { to: "/news", bg: "Новини", en: "News" },
] as const;

/** Apart from the others, because it is not something to read but to do. */
const BOOKING = { to: "/contact", bg: "Запитване", en: "Booking" } as const;

/**
 * The frame every page sits in: brand, navigation, language switch, and the
 * page itself in a centred column. Pages know nothing about any of this.
 *
 * path is the page being shown, which for a moment during a transition is not
 * yet the one in the address bar: see useTurnedPage.
 */
export function Layout({
  lang,
  onLang,
  path,
  children,
}: {
  path: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
  children: ReactNode;
}) {
  const { state } = useAuth();
  const about = useAboutData();
  const location = useLocation();
  // The home page begins with a film that fills the screen, so it gets the
  // whole width, and the header lies over it.
  const home = path === "/";
  // The admin is Georgi's desk. It brings a menu of its own, and wants neither
  // the public one nor the footer.
  const desk = path.startsWith("/admin");

  // On a phone the links live behind a button. What is kept is where the menu
  // was opened, not whether it is open: following any link changes the key, so
  // the menu closes by itself and there is no effect to forget. And forgotten
  // it must be, because the back button brings the same key again.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const isOpen = openedAt === location.key;
  if (openedAt !== null && !isOpen) setOpenedAt(null);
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

  // Over the top of a page the header is only its words. Once something has
  // slid under it, it becomes glass, so that the words can still be read.
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    let begins = 0;
    const look = () => setCovers(window.scrollY > begins + 12);
    const measure = () => {
      // The film on the home page is not something sliding under the header: it
      // stands still, and carries its own shade. The page begins where it ends.
      // Without movement there is no film, only a page with a picture on top.
      const film = document.querySelector<HTMLElement>("[data-show]:not([data-calm])");
      begins = film === null ? 0 : film.offsetHeight - window.innerHeight * 0.12;
      look();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    window.addEventListener("scroll", look, { passive: true });
    return () => {
      sizes.disconnect();
      window.removeEventListener("scroll", look);
    };
  }, [path]);

  return (
    <>
      {/* The first thing the keyboard reaches: a way past six navigation
          links, on every page. Off the screen until it is focused. */}
      <a href="#main" className={styles.skip}>
        {en ? "Skip to the content" : "Към съдържанието"}
      </a>

      <header
        className={styles.header}
        data-covers={covers || undefined}
        data-over={(home && !covers) || undefined}
        onKeyDown={closeOnEscape}
      >
        <div className={styles.bar} data-desk={desk || undefined}>
          <Link to="/" className={styles.brand}>
            {en ? "Georgi Peev" : "Георги Пеев"}
          </Link>

          {/* NavLink knows whether its address is the current one and sets
              aria-current="page" — the CSS keys the underline off that. */}
          {!desk && <nav id="menu" className={`${styles.nav} ${isOpen ? styles.open : ""}`}>
            {PAGES.map((page, i) => (
              <NavLink key={page.to} to={page.to} style={{ "--i": i } as CSSProperties}>
                {page[lang]}
              </NavLink>
            ))}
            {state.status === "signedIn" && (
              <NavLink to="/admin" style={{ "--i": PAGES.length } as CSSProperties}>
                {en ? "Admin" : "Админ"}
              </NavLink>
            )}
            <NavLink to={BOOKING.to} className={styles.booking} style={{ "--i": PAGES.length + 1 } as CSSProperties}>
              {BOOKING[lang]}
            </NavLink>
          </nav>}

          <div className={styles.lang} role="group" aria-label={en ? "Language" : "Език"}>
            <button type="button" aria-pressed={!en} onClick={() => onLang("bg")}>
              БГ
            </button>
            <button type="button" aria-pressed={en} onClick={() => onLang("en")}>
              EN
            </button>
          </div>

          {!desk && <button
            ref={toggle}
            type="button"
            className={styles.toggle}
            aria-expanded={isOpen}
            aria-controls="menu"
            aria-label={en ? "Menu" : "Меню"}
            onClick={() => setOpenedAt(isOpen ? null : location.key)}
          >
            <span className={styles.lines} aria-hidden="true" />
          </button>}
        </div>
      </header>

      {/* The home page has its own, because there it begins with a stage. */}
      {!desk && !home && <div className={styles.air}><Embers over="page" /></div>}

      {/* Focused by the page transition, so that a screen reader starts reading
          the new page; it cannot be reached with the keyboard itself. */}
      <main id="main" tabIndex={-1} className={`${styles.main} ${home ? styles.bleed : ""} ${desk ? styles.desk : ""}`}>
        {children}
      </main>

      {!desk && <ToTop lang={lang} />}

      <footer className={styles.footer} hidden={desk}>
        <div className={styles.end}>
          <div className={styles.who}>
            <Link to="/" className={styles.signature}>
              {en ? "Georgi Peev" : "Георги Пеев"}
            </Link>
            <p>{en ? "Pop and rock singer, actor and musician" : "Поп и рок певец, актьор и музикант"}</p>
          </div>

          <nav className={styles.column} aria-labelledby="foot-pages">
            <h2 id="foot-pages">{en ? "Pages" : "Страници"}</h2>
            {[...PAGES, BOOKING].map((page) => (
              <Link key={page.to} to={page.to}>
                {page[lang]}
              </Link>
            ))}
          </nav>

          {/* Where to listen, on every page. Absent until Georgi has set one. */}
          {about.status === "ready" && about.about.links.length > 0 && (
            <div className={styles.column}>
              <h2 id="foot-links">{en ? "Follow" : "Следвайте"}</h2>
              <Links links={about.about.links} labelledBy="foot-links" />
            </div>
          )}

          <div className={styles.print}>
            <small>© {new Date().getFullYear()} {en ? "Georgi Peev" : "Георги Пеев"}</small>
            <Link to="/privacy">{en ? "Privacy" : "Лични данни"}</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
