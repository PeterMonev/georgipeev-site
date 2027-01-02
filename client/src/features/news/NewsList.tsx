import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { usePageTitle } from "../../lib/usePageTitle";
import { Failure, Notice } from "../../components/Notice";
import { Stories } from "./Stories";
import { useNews } from "./useNews";
import { Waiting } from "../../components/Waiting";

/** Everything there is to read, the newest first. */
export function NewsList({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const state = useNews(lang);
  usePageTitle(en ? "News" : "Новини", lang);

  return (
    <section>
      <PageHead
        title={en ? "News" : "Новини"}
        lede={en ? "New songs, concerts and what is coming next." : "Нови песни, концерти и какво предстои."}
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
        <Stories stories={state.stories} lang={lang} />
      )}
    </section>
  );
}
