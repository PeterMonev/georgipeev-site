import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, Outlet, useLocation, useNavigationType } from "react-router";
import { getUnreadEnquiries } from "../../../api/adminEnquiries";
import type { Lang } from "../../../api/types";
import { useAuth } from "../../auth/useAuth";
import { InboxContext, type Inbox } from "../ui/adminContext";
import { AskProvider } from "../ui/AskProvider";
import { Icon, type IconName } from "../ui/Icon";
import { LeaveProvider } from "../ui/LeaveProvider";
import { NotifyProvider } from "../ui/NotifyProvider";
import { Skeleton } from "../ui/States";
import { useInbox, useLeave } from "../ui/useAdmin";
import styles from "./AdminFrame.module.css";

type Place = { to: string; icon: IconName; bg: string; en: string };

const home: Place = { to: "/admin", icon: "home", bg: "Начало", en: "Home" };
const concerts: Place = { to: "/admin/concerts", icon: "concerts", bg: "Концерти", en: "Concerts" };
const enquiries: Place = { to: "/admin/enquiries", icon: "enquiries", bg: "Запитвания", en: "Enquiries" };
const photos: Place = { to: "/admin/photos", icon: "photos", bg: "Снимки", en: "Pictures" };
const songs: Place = { to: "/admin/songs", icon: "songs", bg: "Песни", en: "Songs" };
const news: Place = { to: "/admin/news", icon: "news", bg: "Новини", en: "News" };
const pages: Place = { to: "/admin/pages", icon: "pages", bg: "Страници", en: "Pages" };
const about: Place = { to: "/admin/about", icon: "about", bg: "За мен и връзки", en: "About and links" };
const password: Place = { to: "/admin/password", icon: "password", bg: "Парола", en: "Password" };

/** On a computer everything is in view. */
const side = [home, concerts, enquiries, photos, songs, news, about, pages];
/** Under the thumb: what is opened most; the rest is one press further. */
const bar = [home, concerts, enquiries, photos];
const rest = [songs, news, about, pages, password];

/**
 * What stands around every page behind the sign-in: where you can go, how many
 * enquiries wait, and the things any page may need — a word in the corner, a
 * question before something is lost.
 *
 * It arrives with the admin and not with the site, so visitors never download
 * any of it.
 */
export function AdminFrame({ lang }: { lang: Lang }) {
  return (
    <NotifyProvider lang={lang}>
      <AskProvider lang={lang}>
        <LeaveProvider lang={lang}>
          <InboxProvider>
            <Shell lang={lang} />
          </InboxProvider>
        </LeaveProvider>
      </AskProvider>
    </NotifyProvider>
  );
}

/** Nobody is told when an enquiry arrives, so the menu keeps asking. */
function InboxProvider({ children }: { children: ReactNode }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    function look() {
      // A telephone in a pocket has nobody to tell.
      if (document.hidden) return;

      getUnreadEnquiries(controller.signal)
        .then((answer) => setUnread(answer.unread))
        // No count rather than an error: the page behind it says what is wrong.
        .catch(() => {});
    }

    look();
    const everyMinute = window.setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);

    return () => {
      controller.abort();
      window.clearInterval(everyMinute);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  const inbox = useMemo<Inbox>(() => ({ unread, setUnread }), [unread]);

  return <InboxContext value={inbox}>{children}</InboxContext>;
}

function Shell({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state } = useAuth();
  const leave = useSignOut();
  const { pathname } = useLocation();
  const how = useNavigationType();

  // The enquiries are one page however many of them are opened on it.
  const page = pathname.startsWith("/admin/enquiries") ? "/admin/enquiries" : pathname;

  useEffect(() => {
    // Going back returns to where the list was left; the browser sees to it.
    if (how !== "POP") window.scrollTo(0, 0);
    // `how` belongs to the same move as `page`, and is no reason of its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <div className={styles.frame}>
      <div className={styles.shade} aria-hidden="true" />

      <aside className={styles.side}>
        <nav aria-label={en ? "Backstage" : "Зад кулисите"}>
          <p className="kicker">{en ? "Backstage" : "Зад кулисите"}</p>
          {side.map((place) => (
            <PlaceLink key={place.to} place={place} lang={lang} />
          ))}
        </nav>

        <div className={styles.foot}>
          <Link to="/">
            <Icon name="out" />
            {en ? "See the site" : "Виж сайта"}
          </Link>
          <PlaceLink place={password} lang={lang} />
          <button type="button" onClick={leave}>
            <Icon name="leave" />
            {en ? "Sign out" : "Изход"}
          </button>
          {state.status === "signedIn" && <small title={state.user.email}>{state.user.email}</small>}
        </div>
      </aside>

      <div className={styles.page}>
        {/* Around the page only, so the menu stays while the next page comes. */}
        <Suspense fallback={<Skeleton lang={lang} />}>
          <Outlet />
        </Suspense>
      </div>

      <TabBar lang={lang} onLeave={leave} />
    </div>
  );
}

/** Signs out, once nothing unsaved would be lost by it. */
function useSignOut() {
  const { signOut } = useAuth();
  const { mayLeave } = useLeave();

  return useCallback(async () => {
    // The UI already forgets the user in `finally`; a failed server call has
    // nothing left to tell us, so it is swallowed here on purpose.
    if (await mayLeave()) signOut().catch(() => {});
  }, [mayLeave, signOut]);
}

function PlaceLink({ place, lang, onClick }: { place: Place; lang: Lang; onClick?: () => void }) {
  const en = lang === "en";
  const { unread } = useInbox();
  const waiting = place === enquiries ? unread : 0;

  return (
    // `end` only for the first page: every other address begins with its own.
    <NavLink to={place.to} end={place === home} onClick={onClick}>
      <Icon name={place.icon} />
      <span>{en ? place.en : place.bg}</span>
      {waiting > 0 && (
        <span className={styles.count} aria-label={en ? `${waiting} unread` : `${waiting} непрочетени`}>
          {waiting}
        </span>
      )}
    </NavLink>
  );
}

/** The same places along the bottom of a phone, and a sheet with the rest. */
function TabBar({ lang, onLeave }: { lang: Lang; onLeave: () => void }) {
  const en = lang === "en";
  const sheet = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const isInRest = rest.some((place) => pathname.startsWith(place.to));

  const close = () => sheet.current?.close();

  // Out of the page: a fixed bar inside it would be pinned to any ancestor
  // that happens to be blurred or animated instead of to the screen.
  return createPortal(
    <>
      <nav className={styles.tabs} aria-label={en ? "Backstage" : "Зад кулисите"}>
        {bar.map((place) => (
          <PlaceLink key={place.to} place={place} lang={lang} />
        ))}
        <button type="button" aria-haspopup="dialog" data-active={isInRest} onClick={() => sheet.current?.showModal()}>
          <Icon name="more" />
          <span>{en ? "More" : "Още"}</span>
        </button>
      </nav>

      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-label={en ? "More" : "Още"}
        onClick={(event) => {
          // A press on the shade around the sheet lands on the dialog itself.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div>
          {rest.map((place) => (
            <PlaceLink key={place.to} place={place} lang={lang} onClick={close} />
          ))}
          <hr />
          <Link to="/" onClick={close}>
            <Icon name="out" />
            {en ? "See the site" : "Виж сайта"}
          </Link>
          <button
            type="button"
            onClick={() => {
              close();
              onLeave();
            }}
          >
            <Icon name="leave" />
            {en ? "Sign out" : "Изход"}
          </button>
        </div>
      </dialog>
    </>,
    document.body,
  );
}
