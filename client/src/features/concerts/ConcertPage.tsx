import { useState } from "react";
import { usePageTitle } from "../../lib/usePageTitle";
import { Link, useParams } from "react-router";
import type { Lang } from "../../api/types";
import styles from "../../styles/article.module.css";
import { formatWhen } from "../../lib/dates";
import { useConcert, type ConcertState } from "./useConcert";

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

  // Read once, when the page is opened. Rendering has to give the same answer
  // every time it runs, and a concert that ends while somebody is reading
  // about it is not worth a page that changes under them.
  const [openedAt] = useState(() => Date.now());

  usePageTitle(titleOf(state, en), lang);

  const back = (
    <Link to="/concerts" className={styles.back}>
      ← {en ? "All dates" : "Всички участия"}
    </Link>
  );

  switch (state.status) {
    case "loading":
      return <p>{en ? "Loading…" : "Зарежда се…"}</p>;

    case "notFound":
      return (
        <section>
          {back}
          <h1>{en ? "No such concert" : "Няма такъв концерт"}</h1>
        </section>
      );

    case "error":
      return (
        <p role="alert" className="alert">
          {en ? "Could not load this concert." : "Концертът не се зареди."}
        </p>
      );

    case "ready": {
      const { concert } = state;

      // A direct link to an old concert still works on purpose: a link in
      // somebody's message from last year should not break. But tickets for a
      // concert that has been are not tickets, so the page says so instead of
      // offering them.
      const over = new Date(concert.startsAt).getTime() < openedAt;

      return (
        <article className={styles.article}>
          {back}

          <p className="kicker">
            <time dateTime={concert.startsAt}>{formatWhen(concert.startsAt, lang)}</time>
          </p>
          <h1 className={styles.title}>{concert.venue}</h1>

          <p className={styles.meta}>
            {concert.city}
            {concert.note && <> · {concert.note}</>}
          </p>

          {concert.description && <p className={styles.description}>{concert.description}</p>}

          <div className={styles.actions}>
            {over ? (
              <p className={styles.over}>
                {en ? "This concert has been." : "Този концерт вече е бил."}
              </p>
            ) : (
              <>
                {concert.ticketUrl && (
                  <a
                    href={concert.ticketUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    {en ? "Tickets" : "Билети"}
                    {/* It leaves the site; saying so is kinder than letting a
                        new tab appear without warning. */}
                    <span className={styles.away} aria-hidden="true">↗</span>
                  </a>
                )}

                {/* A date on a page has to be copied into a telephone by hand,
                    which is where most people give up. */}
                <a
                  href={`/api/concerts/${encodeURIComponent(concert.slug)}/calendar.ics?lang=${lang}`}
                  className="btn btn-quiet"
                  download={`${concert.slug}.ics`}
                >
                  {en ? "Add to calendar" : "В календара"}
                </a>
              </>
            )}
          </div>
        </article>
      );
    }

    default: {
      // If a fifth status is added to the union and this switch does not handle
      // it, this assignment stops compiling. The forgotten case becomes a build
      // error instead of a blank screen.
      const unhandled: never = state;
      return unhandled;
    }
  }
}
