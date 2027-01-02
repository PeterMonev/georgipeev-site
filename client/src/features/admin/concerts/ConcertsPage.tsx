import { Thing } from "../../../components/things/Thing";
import { useState } from "react";
import { Link } from "react-router";
import { deleteConcert, listAdminConcerts, publishConcert } from "../../../api/adminConcerts";
import type { ConcertAdminListItem, Lang } from "../../../api/types";
import { formatWhenParts } from "../../../lib/dates";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { Icon } from "../ui/Icon";
import { Search, Segments } from "../ui/ListTools";
import { matches } from "../ui/matches";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { Switch } from "../ui/Switch";
import { useLoad } from "../ui/useLoad";
import { useRowActions } from "../ui/useRowActions";
import { useSegment } from "../ui/useSegment";
import { distance, sofiaDay } from "../ui/when";
import { deleteQuestion } from "./deleteQuestion";

const parts = ["ahead", "past", "drafts"] as const;
type Part = (typeof parts)[number];

export function ConcertsPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload, change } = useLoad(listAdminConcerts);
  const [now] = useState(() => Date.now());
  const [part, setPart] = useSegment(parts);
  const [query, setQuery] = useState("");
  usePageTitle(en ? "Concerts" : "Концерти", lang);

  const actions = useRowActions<ConcertAdminListItem>({
    lang,
    change,
    publish: publishConcert,
    remove: deleteConcert,
    question: (concert) => deleteQuestion(concert.venue, concert.city, lang),
  });

  const all = state.status === "ready" ? state.data : [];
  const isPast = (concert: ConcertAdminListItem) => Date.parse(concert.startsAt) < now;

  // The server lists the newest first, which is right for what has been. What
  // is ahead is read the other way round: the nearest is the one that matters.
  const within: Record<Part, ConcertAdminListItem[]> = {
    ahead: all.filter((c) => !isPast(c)).reverse(),
    past: all.filter(isPast),
    drafts: all.filter((c) => !c.isPublished),
  };

  const shown = within[part].filter((c) => matches(query, c.venue, c.city, sofiaDay(c.startsAt)));

  return (
    <section>
      <PageHead title={en ? "Concerts" : "Концерти"} thing={<Thing name="opera" sizes="340px" />}>
        <Link to="/admin/concerts/new" className="btn">
          <Icon name="plus" size={16} />
          {en ? "New concert" : "Нов концерт"}
        </Link>
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && all.length === 0 && (
        <Empty
          icon="concerts"
          title={en ? "No concerts yet" : "Още няма концерти"}
          action={
            <Link to="/admin/concerts/new" className="btn">
              {en ? "Add the first one" : "Добави първия"}
            </Link>
          }
        >
          {en
            ? "A date, a town and a venue are enough. You can keep it as a draft until it is announced."
            : "Стигат дата, град и зала. Докато не го обявиш, може да си стои като чернова."}
        </Empty>
      )}

      {state.status === "ready" && all.length > 0 && (
        <>
          <div className={a.tools}>
            <Segments
              label={en ? "Which concerts" : "Кои концерти"}
              shown={part}
              onShow={setPart}
              segments={[
                { key: "ahead", label: en ? "Upcoming" : "Предстоящи", count: within.ahead.length },
                { key: "past", label: en ? "Past" : "Минали", count: within.past.length },
                { key: "drafts", label: en ? "Drafts" : "Чернови", count: within.drafts.length },
              ]}
            />
            {all.length > 5 && <Search lang={lang} value={query} onChange={setQuery} />}
          </div>

          {shown.length === 0 ? (
            <Nothing lang={lang} part={part} isSearch={query.trim() !== ""} />
          ) : (
            <ul className={a.rows}>
              {shown.map((concert) => (
                <ConcertRow
                  key={concert.id}
                  lang={lang}
                  now={now}
                  concert={concert}
                  isPast={isPast(concert)}
                  onPublish={(isPublished) => void actions.setPublished(concert, isPublished)}
                  onDelete={() => void actions.askAndRemove(concert)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function ConcertRow({
  lang,
  now,
  concert,
  isPast,
  onPublish,
  onDelete,
}: {
  lang: Lang;
  now: number;
  concert: ConcertAdminListItem;
  isPast: boolean;
  onPublish: (isPublished: boolean) => void;
  onDelete: () => void;
}) {
  const en = lang === "en";
  const when = formatWhenParts(concert.startsAt, lang);
  const year = sofiaDay(concert.startsAt).slice(0, 4);
  const isThisYear = year === sofiaDay(new Date(now).toISOString()).slice(0, 4);

  return (
    <li className={`${a.item} ${concert.isPublished ? "" : a.draft}`}>
      <time dateTime={concert.startsAt} className={`${a.lead} ${a.date}`}>
        <strong>{when.day}</strong>
        <span>{isThisYear ? when.month : `${when.month} ’${year.slice(2)}`}</span>
      </time>

      <div className={a.what}>
        <Link to={`/admin/concerts/${concert.id}`}>{concert.venue}</Link>
        <p>
          <span>
            {concert.city} · {when.time}
          </span>
          <span>{distance(concert.startsAt, now, lang)}</span>
          {/* Worth saying only while something can still come of it. */}
          {!isPast && concert.awaitsEnglish && (
            <span className={a.waits}>{en ? "no English yet" : "без английски"}</span>
          )}
          {!isPast && concert.ticketUrl === null && (
            <span className={a.waits}>{en ? "no ticket link" : "без линк за билети"}</span>
          )}
        </p>
      </div>

      <div className={a.controls}>
        <Switch
          lang={lang}
          isOn={concert.isPublished}
          onChange={onPublish}
          what={`${concert.city}, ${concert.venue}`}
        />
        <Link
          to={`/admin/concerts/new?from=${concert.id}`}
          className={a.icon}
          title={en ? "Use again for a new date" : "Същото, на нова дата"}
          aria-label={en ? "Use again for a new date" : "Същото, на нова дата"}
        >
          <Icon name="copy" />
        </Link>
        <button
          type="button"
          className={`${a.icon} ${a.iconDanger}`}
          title={en ? "Delete" : "Изтрий"}
          aria-label={en ? "Delete" : "Изтрий"}
          onClick={onDelete}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}

function Nothing({ lang, part, isSearch }: { lang: Lang; part: Part; isSearch: boolean }) {
  const en = lang === "en";

  if (isSearch) {
    return <Empty icon="search" title={en ? "Nothing like that here" : "Тук няма такъв концерт"} />;
  }

  switch (part) {
    case "ahead":
      return (
        <Empty
          icon="calendar"
          title={en ? "Nothing ahead" : "Няма предстоящи"}
          action={
            <Link to="/admin/concerts/new" className="btn">
              {en ? "New concert" : "Нов концерт"}
            </Link>
          }
        >
          {en
            ? "The site tells visitors that no dates have been announced."
            : "На сайта сега пише, че още няма обявени дати."}
        </Empty>
      );
    case "past":
      return <Empty icon="calendar" title={en ? "No past concerts" : "Няма минали концерти"} />;
    case "drafts":
      return <Empty icon="check" title={en ? "No drafts: everything is on the site" : "Няма чернови — всичко е на сайта"} />;
  }
}
