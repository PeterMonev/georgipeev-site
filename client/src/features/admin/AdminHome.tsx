import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { getAdminOverview } from "../../api/adminOverview";
import type { AdminOverview, EnquiryItem, Lang, NextConcert, Tally } from "../../api/types";
import { formatWhenParts } from "../../lib/dates";
import { toSofiaLocal } from "../../lib/sofiaTime";
import { usePageTitle } from "../../lib/usePageTitle";
import styles from "./AdminHome.module.css";
import { Meters } from "../../components/things/Meters";
import { Thing } from "../../components/things/Thing";
import { DressingRoom } from "./DressingRoom";
import { Icon } from "./ui/Icon";
import { LoadError, Skeleton } from "./ui/States";
import { useLoad } from "./ui/useLoad";
import { distance, formatDay } from "./ui/when";

/** The hour in Sofia decides, wherever the telephone is at the moment. */
function greeting(now: number, en: boolean): string {
  const hour = Number(toSofiaLocal(new Date(now).toISOString()).slice(11, 13));
  if (hour >= 5 && hour < 11) return en ? "Good morning, Georgi" : "Добро утро, Георги";
  if (hour >= 11 && hour < 18) return en ? "Good afternoon, Georgi" : "Добър ден, Георги";
  return en ? "Good evening, Georgi" : "Добър вечер, Георги";
}

/** The first page behind the sign-in. It answers one question: what waits for me? */
export function AdminHome({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload } = useLoad(getAdminOverview);
  // Read once, when the page is opened: rendering has to give the same answer
  // every time it runs.
  const [now] = useState(() => Date.now());
  usePageTitle(en ? "Backstage" : "Зад кулисите", lang);

  return (
    <section>
      <DressingRoom
        lang={lang}
        day={formatDay(new Date(now).toISOString(), lang)}
        title={greeting(now, en)}
        overview={state.status === "ready" ? state.data : null}
      />

      {state.status === "loading" && <Skeleton lang={lang} rows={3} shape="block" />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && (
        <div className={styles.board}>
          <div className={styles.first}>
            <Ticket lang={lang} now={now} concert={state.data.nextConcert} />
            <Waiting lang={lang} now={now} unread={state.data.unreadEnquiries} newest={state.data.newestEnquiry} />
          </div>

          <QuickActions lang={lang} />
          <Numbers lang={lang} overview={state.data} />
        </div>
      )}
    </section>
  );
}

/** The next concert, as the ticket somebody has in a pocket. */
function Ticket({ lang, now, concert }: { lang: Lang; now: number; concert: NextConcert | null }) {
  const en = lang === "en";

  if (concert === null) {
    return (
      <div className={`${styles.ticket} ${styles.blank}`}>
        <div className={styles.stub} aria-hidden="true">
          <Icon name="concerts" size={34} />
        </div>
        <div className={styles.body}>
          <p className="kicker">{en ? "Next concert" : "Следващ концерт"}</p>
          <h2>{en ? "No date announced" : "Няма обявена дата"}</h2>
          <p>
            {en
              ? "As soon as you publish one, it comes here and on the front page of the site."
              : "Щом публикуваш концерт, той идва тук и на първата страница на сайта."}
          </p>
          <div className={styles.actions}>
            <Link to="/admin/concerts/new" className="btn">
              {en ? "Add a concert" : "Добави концерт"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const when = formatWhenParts(concert.startsAt, lang);

  return (
    <article className={styles.ticket}>
      <div className={styles.stub}>
        <time dateTime={concert.startsAt}>
          <strong>{when.day}</strong>
          <span>{when.month}</span>
        </time>
      </div>
      <div className={styles.body}>
        <p className="kicker">{en ? "Next concert" : "Следващ концерт"}</p>
        <h2>{concert.venue}</h2>
        <p>
          {concert.city} · {when.time}
        </p>
        <p className={styles.left}>{distance(concert.startsAt, now, lang)}</p>
        <div className={styles.actions}>
          <Link to={`/admin/concerts/${concert.id}`} className="btn">
            {en ? "Open" : "Отвори"}
          </Link>
          <Link to={`/concerts/${concert.slug}`} className="btn btn-quiet">
            {en ? "On the site" : "Виж на сайта"}
          </Link>
        </div>
      </div>
    </article>
  );
}

/** The people who wrote and have not had an answer, the newest of them by name. */
function Waiting({
  lang,
  now,
  unread,
  newest,
}: {
  lang: Lang;
  now: number;
  unread: number;
  newest: EnquiryItem | null;
}) {
  const en = lang === "en";

  if (newest === null) {
    return (
      <div className={styles.waiting}>
        <p className="kicker">{en ? "Enquiries" : "Запитвания"}</p>
        <h2>{en ? "Everything is read" : "Всичко е прочетено"}</h2>
        <p className={styles.quote}>
          {en ? "When somebody writes, you will see it here first." : "Когато някой пише, ще го видиш първо тук."}
        </p>
        <Link to="/admin/enquiries" className="btn btn-quiet">
          {en ? "All enquiries" : "Всички запитвания"}
        </Link>
      </div>
    );
  }

  return (
    <div className={`${styles.waiting} ${styles.lit}`}>
      <p className="kicker">
        {en
          ? unread === 1 ? "1 new enquiry" : `${unread} new enquiries`
          : unread === 1 ? "1 ново запитване" : `${unread} нови запитвания`}
      </p>
      <h2>{newest.name}</h2>
      <p className={styles.meta}>
        {distance(newest.createdUtc, now, lang)}
        {newest.eventDate !== null && (
          <>
            {" · "}
            {en ? "for " : "за "}
            {formatDay(newest.eventDate, lang)}
          </>
        )}
      </p>
      {/* Written by a stranger: shown as text, and only its beginning. */}
      <p className={styles.quote}>{newest.message}</p>
      <div className={styles.actions}>
        <Link to={`/admin/enquiries/${newest.id}`} className="btn">
          {en ? "Read" : "Прочети"}
        </Link>
        {unread > 1 && (
          <Link to="/admin/enquiries" className="btn btn-quiet">
            {en ? "See all" : "Виж всички"}
          </Link>
        )}
      </div>
    </div>
  );
}

const SIZES = "260px";

const quick: { to: string; thing: ReactNode; bg: string; en: string }[] = [
  { to: "/admin/concerts/new", thing: <Thing name="opera" sizes={SIZES} />, bg: "Нов концерт", en: "New concert" },
  { to: "/admin/photos", thing: <Thing name="lens" sizes={SIZES} />, bg: "Качи снимки", en: "Add pictures" },
  { to: "/admin/songs/new", thing: <Meters isPlaying={false} />, bg: "Нова песен", en: "New song" },
  { to: "/admin/news/new", thing: <Thing name="horn" sizes={SIZES} />, bg: "Нова новина", en: "New story" },
  { to: "/admin/pages", thing: <Thing name="quill" sizes={SIZES} />, bg: "Смени текст", en: "Change a text" },
];

function QuickActions({ lang }: { lang: Lang }) {
  return (
    <ul className={styles.quick}>
      {quick.map((action) => (
        <li key={action.to}>
          <Link to={action.to}>
            {action.thing}
            <span>{lang === "en" ? action.en : action.bg}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Numbers({ lang, overview }: { lang: Lang; overview: AdminOverview }) {
  const en = lang === "en";

  const number = (to: string, [one, many]: [string, string], count: number, tally: Tally, more?: ReactNode) => (
    <li>
      <Link to={to}>
        <strong>{count}</strong>
        <span>{count === 1 ? one : many}</span>
        <small>
          {more ??
            (tally.drafts === 0
              ? en ? "no drafts" : "без чернови"
              : en
                ? tally.drafts === 1 ? "1 draft" : `${tally.drafts} drafts`
                : tally.drafts === 1 ? "1 чернова" : `${tally.drafts} чернови`)}
        </small>
      </Link>
    </li>
  );

  const hidden = overview.photos.drafts;

  return (
    <ul className={styles.numbers} aria-label={en ? "On the site now" : "Сега на сайта"}>
      {number(
        "/admin/concerts",
        en ? ["upcoming concert", "upcoming concerts"] : ["предстоящ концерт", "предстоящи концерта"],
        overview.upcomingConcerts,
        overview.concerts,
      )}
      {number("/admin/songs", en ? ["song", "songs"] : ["песен", "песни"], overview.songs.published, overview.songs)}
      {number("/admin/news", en ? ["story", "stories"] : ["новина", "новини"], overview.news.published, overview.news)}
      {number(
        "/admin/photos",
        en ? ["picture", "pictures"] : ["снимка", "снимки"],
        overview.photos.published,
        overview.photos,
        hidden === 0
          ? en ? "none hidden" : "няма скрити"
          : en
            ? `${hidden} hidden`
            : hidden === 1 ? "1 скрита" : `${hidden} скрити`,
      )}
    </ul>
  );
}
