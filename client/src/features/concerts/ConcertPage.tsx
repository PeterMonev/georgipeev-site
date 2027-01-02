import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import type { ConcertDetail, Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { usePageTitle } from "../../lib/usePageTitle";
import { ConcertActions } from "./ConcertActions";
import styles from "./ConcertPage.module.css";
import { ConcertRows } from "./ConcertRows";
import { useConcert, type ConcertState } from "./useConcert";
import { useConcerts } from "./useConcerts";
import { Trouble } from "./Waiting";
import { countdown, whenOf } from "./when";

/** How many of the other dates stand under a concert. */
const OTHERS = 3;

/** What the tab is called in each state; null while there is nothing to call it. */
function titleOf(state: ConcertState, en: boolean): string | null {
  switch (state.status) {
    case "loading":
      return null;
    case "notFound":
      return en ? "No such concert" : "Няма такъв концерт";
    case "error":
      return "";
    case "ready":
      return `${state.concert.venue}, ${state.concert.city}`;
  }
}

export function ConcertPage({ lang }: { lang: Lang }) {
  const en = lang === "en";

  // useParams reads the placeholders from the route pattern. Even though the
  // route is "/concerts/:slug" and slug cannot really be missing, the type is
  // string | undefined: the hook has no idea which route rendered this
  // component, so it cannot promise the parameter exists.
  const { slug } = useParams<{ slug: string }>();

  const state = useConcert(slug, lang);
  usePageTitle(titleOf(state, en), lang);

  const back = (
    <Link to="/concerts" className={styles.back}>
      <span aria-hidden="true">←</span> {en ? "All concerts" : "Всички концерти"}
    </Link>
  );

  switch (state.status) {
    case "loading":
      return (
        <div className={styles.waiting}>
          {back}
          <p role="status">{en ? "Loading…" : "Зарежда се…"}</p>
        </div>
      );

    case "notFound":
      return (
        <section className={styles.waiting}>
          {back}
          <Title className={styles.venue}>{en ? "No such concert" : "Няма такъв концерт"}</Title>
          <p className={styles.place}>
            {en
              ? "The address may have a letter wrong, or the date has been withdrawn."
              : "Може в адреса да има сгрешена буква, а може датата да е свалена."}
          </p>
        </section>
      );

    case "error":
      return (
        <div className={styles.waiting}>
          {back}
          <Trouble what={en ? "This concert did not load." : "Концертът не се зареди."} lang={lang} />
        </div>
      );

    case "ready":
      // Keyed by the concert: going from one to another under "More dates" is
      // a new poster, and not the old one with its words exchanged.
      return <Poster key={state.concert.slug} concert={state.concert} lang={lang} back={back} />;

    default: {
      // If a fifth status is added to the union and this switch does not handle
      // it, this assignment stops compiling. The forgotten case becomes a build
      // error instead of a blank screen.
      const unhandled: never = state;
      return unhandled;
    }
  }
}

/** The concert as it would hang on a wall: the day, the place, and then the rest. */
function Poster({ concert, lang, back }: { concert: ConcertDetail; lang: Lang; back: ReactNode }) {
  const en = lang === "en";

  // Read once, when the page is opened. Rendering has to give the same answer
  // every time it runs, and a concert that ends while somebody is reading
  // about it is not worth a page that changes under them.
  const [openedAt] = useState(() => Date.now());

  // A direct link to an old concert still works on purpose: a link in
  // somebody's message from last year should not break. But tickets for a
  // concert that has been are not tickets, so the page says so instead of
  // offering them.
  const over = new Date(concert.startsAt).getTime() < openedAt;
  const when = whenOf(concert.startsAt, lang);

  return (
    <article>
      <div className={styles.over}>
        {back}
        {!over && <p className="kicker">{countdown(concert.startsAt, openedAt, lang).said}</p>}
      </div>

      <header className={styles.poster} data-over={over || undefined}>
        <time dateTime={concert.startsAt} className={styles.when}>
          <Reveal as="span" className={styles.day}>
            {when.day}
          </Reveal>
          <Reveal as="span" index={2} className={styles.month}>
            {when.month} <span>{when.year}</span>
          </Reveal>
          <Reveal as="span" index={3} className={styles.hour}>
            {when.weekday} <span>{when.time}</span>
          </Reveal>
        </time>

        <Title className={concert.venue.length > 20 ? `${styles.venue} ${styles.long}` : styles.venue}>
          {concert.venue}
        </Title>
        <Reveal as="p" index={3} className={styles.place}>
          {concert.city}
          {concert.note && <> · {concert.note}</>}
        </Reveal>

        <Reveal index={4} className={styles.actions}>
          <ConcertActions concert={concert} over={over} lang={lang} />
        </Reveal>
      </header>

      {concert.description && (
        <>
          <Reveal how="line" className={styles.line} />
          <Reveal as="p" className={styles.description}>
            {concert.description}
          </Reveal>
        </>
      )}

      <Others except={concert.slug} lang={lang} title={en ? "More dates" : "Още дати"} />
    </article>
  );
}

/** Whoever cannot come on this evening may be able to come on another. */
function Others({ except, lang, title }: { except: string; lang: Lang; title: string }) {
  const state = useConcerts(lang);
  // Nothing while loading and nothing on failure: this is a suggestion under
  // a page that is complete without it.
  const others = state.status === "ready" ? state.concerts.filter((c) => c.slug !== except).slice(0, OTHERS) : [];
  if (others.length === 0) return null;

  return (
    <section className={styles.others}>
      <Title as="h2" className={styles.othersTitle}>
        {title}
      </Title>
      <ConcertRows concerts={others} lang={lang} heading="h3" />
    </section>
  );
}
