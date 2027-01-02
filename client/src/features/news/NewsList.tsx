import { Link } from "react-router";
import type { Lang, NewsListItem } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { usePageTitle } from "../../lib/usePageTitle";
import { LeadStory } from "./LeadStory";
import { NewsIndex } from "./NewsIndex";
import { Failure, Notice } from "../../components/Notice";
import { useNews } from "./useNews";
import { Waiting } from "../../components/Waiting";

/** The front page of a paper: one story that takes half of it, and an index. */
export function NewsList({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useNews(lang);
  usePageTitle(en ? "News" : "Новини", lang);

  return (
    <section>
      <PageHead
        kicker={en ? "Latest" : "Последно"}
        title={en ? "News" : "Новини"}
        aside={state.status === "ready" && state.stories.length > 1 ? count(state.stories, en) : undefined}
      />

      {state.status === "loading" && <Waiting lang={lang} />}

      {state.status === "error" && (
        <Failure lang={lang}>{en ? "Could not load the news." : "Новините не се заредиха."}</Failure>
      )}

      {state.status === "ready" && state.stories.length === 0 && (
        <Notice
          actions={
            <Link to="/concerts" className="btn">
              {en ? "Concerts" : "Концерти"}
            </Link>
          }
        >
          {en ? "No news yet." : "Още няма новини."}
        </Notice>
      )}

      {state.status === "ready" && state.stories.length > 0 && (
        <>
          <LeadStory story={state.stories[0]} lang={lang} />
          <NewsIndex stories={state.stories.slice(1)} lang={lang} />
        </>
      )}
    </section>
  );
}

function count(stories: NewsListItem[], en: boolean) {
  return en ? `${stories.length} stories` : `${stories.length} новини`;
}
