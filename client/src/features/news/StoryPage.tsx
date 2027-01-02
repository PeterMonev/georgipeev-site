import { Link, useParams } from "react-router";
import type { Lang } from "../../api/types";
import { usePageTitle } from "../../lib/usePageTitle";
import { Failure, Notice } from "../../components/Notice";
import { Story } from "./Story";
import { useStory, type StoryState } from "./useStory";
import { Waiting } from "../../components/Waiting";

/** What the tab is called in each state; null while there is nothing to call it. */
function titleOf(state: StoryState, en: boolean): string | null {
  switch (state.status) {
    case "loading":
      return null;
    case "notFound":
      return en ? "No such story" : "Няма такава новина";
    case "error":
      return "";
    case "ready":
      return state.story.title;
  }
}

export function StoryPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { slug } = useParams<{ slug: string }>();
  const state = useStory(slug, lang);

  usePageTitle(titleOf(state, en), lang);

  switch (state.status) {
    case "loading":
      return <Waiting lang={lang} />;

    case "notFound":
      return (
        <Notice
          heading
          actions={
            <Link to="/news" className="btn">
              {en ? "All news" : "Всички новини"}
            </Link>
          }
        >
          {en ? "No such story" : "Няма такава новина"}
        </Notice>
      );

    case "error":
      return <Failure lang={lang}>{en ? "Could not load this story." : "Новината не се зареди."}</Failure>;

    case "ready":
      // The key makes each story a page of its own: going from one to the next
      // draws everything anew, so the letters of the new title rise as well.
      return <Story key={state.story.slug} story={state.story} lang={lang} />;
  }
}
