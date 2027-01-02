import { Thing } from "../../../components/things/Thing";
import { useState } from "react";
import { Link } from "react-router";
import { deleteStory, listAdminNews, publishStory } from "../../../api/adminNews";
import type { Lang, NewsAdminListItem } from "../../../api/types";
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

const parts = ["all", "site", "drafts"] as const;
type Part = (typeof parts)[number];

export function NewsAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload, change } = useLoad(listAdminNews);
  const [now] = useState(() => Date.now());
  const [part, setPart] = useSegment(parts);
  const [query, setQuery] = useState("");
  usePageTitle(en ? "News" : "Новини", lang);

  const actions = useRowActions<NewsAdminListItem>({
    lang,
    change,
    publish: publishStory,
    remove: deleteStory,
    question: (story) => deleteQuestion(story.title, lang),
    waits: (story) => Date.parse(story.publishedAt) > Date.now(),
  });

  const all = state.status === "ready" ? state.data : [];
  const within: Record<Part, NewsAdminListItem[]> = {
    all,
    site: all.filter((story) => story.isPublished),
    drafts: all.filter((story) => !story.isPublished),
  };
  const shown = within[part].filter((story) => matches(query, story.title));

  return (
    <section>
      <PageHead title={en ? "News" : "Новини"} thing={<Thing name="horn" sizes="340px" />}>
        <Link to="/admin/news/new" className="btn">
          <Icon name="plus" size={16} />
          {en ? "New story" : "Нова новина"}
        </Link>
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && all.length === 0 && (
        <Empty
          icon="news"
          title={en ? "No news yet" : "Още няма новини"}
          action={
            <Link to="/admin/news/new" className="btn">
              {en ? "Write the first one" : "Напиши първата"}
            </Link>
          }
        >
          {en
            ? "A new song, an evening worth remembering, an interview: a title and two sentences are enough."
            : "Нова песен, хубава вечер, интервю — стигат заглавие и две изречения."}
        </Empty>
      )}

      {state.status === "ready" && all.length > 0 && (
        <>
          <div className={a.tools}>
            <Segments
              label={en ? "Which stories" : "Кои новини"}
              shown={part}
              onShow={setPart}
              segments={[
                { key: "all", label: en ? "All" : "Всички", count: within.all.length },
                { key: "site", label: en ? "On the site" : "На сайта", count: within.site.length },
                { key: "drafts", label: en ? "Drafts" : "Чернови", count: within.drafts.length },
              ]}
            />
            {all.length > 5 && <Search lang={lang} value={query} onChange={setQuery} />}
          </div>

          {shown.length === 0 ? (
            <Empty
              icon={query.trim() === "" ? "check" : "search"}
              title={
                query.trim() !== ""
                  ? en ? "No story like that" : "Няма такава новина"
                  : part === "drafts"
                    ? en ? "No drafts" : "Няма чернови"
                    : en ? "Nothing on the site yet" : "На сайта още няма нищо"
              }
            />
          ) : (
            <ul className={a.rows}>
              {shown.map((story) => {
                const when = formatWhenParts(story.publishedAt, lang);

                return (
                  <li key={story.id} className={`${a.item} ${story.isPublished ? "" : a.draft}`}>
                    <time dateTime={story.publishedAt} className={`${a.lead} ${a.date}`}>
                      <strong>{when.day}</strong>
                      <span>
                        {when.month} ’{sofiaDay(story.publishedAt).slice(2, 4)}
                      </span>
                    </time>
                    <div className={a.what}>
                      <Link to={`/admin/news/${story.id}`}>{story.title}</Link>
                      <p>
                        <span>{distance(story.publishedAt, now, lang)}</span>
                        {story.awaitsEnglish && (
                          <span className={a.waits}>{en ? "no English yet" : "без английски"}</span>
                        )}
                      </p>
                    </div>
                    <div className={a.controls}>
                      <Switch
                        lang={lang}
                        isOn={story.isPublished}
                        onChange={(isPublished) => void actions.setPublished(story, isPublished)}
                        what={story.title}
                      />
                      <button
                        type="button"
                        className={`${a.icon} ${a.iconDanger}`}
                        title={en ? "Delete" : "Изтрий"}
                        aria-label={en ? "Delete" : "Изтрий"}
                        onClick={() => void actions.askAndRemove(story)}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
