import { useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import { deleteStory, getAdminStory } from "../../../api/adminNews";
import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { useLoad } from "../ui/useLoad";
import { useRemove } from "../ui/useRemove";
import { deleteQuestion } from "./deleteQuestion";
import { NewsForm } from "./NewsForm";

export function EditStoryPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const remove = useRemove(lang);
  const { state, reload, change } = useLoad(useCallback((signal: AbortSignal) => getAdminStory(id, signal), [id]));
  usePageTitle(state.status === "ready" ? state.data.title.bg : en ? "Story" : "Новина", lang);

  const back = { to: "/admin/news", label: en ? "News" : "Новини" };

  switch (state.status) {
    case "loading":
      return (
        <section>
          <PageHead back={back} title={en ? "Story" : "Новина"} />
          <Skeleton lang={lang} rows={2} shape="block" />
        </section>
      );

    case "notFound":
      return (
        <section>
          <PageHead back={back} title={en ? "Story" : "Новина"} />
          <Empty icon="news" title={en ? "There is no such story" : "Няма такава новина"}>
            {en ? "It has probably been deleted." : "Сигурно вече е изтрита."}
          </Empty>
        </section>
      );

    case "error":
      return <LoadError lang={lang} onRetry={reload} />;

    case "ready": {
      const story = state.data;

      return (
        <section>
          <PageHead back={back} title={story.title.bg}>
            {story.isPublished && (
              <a href={`/news/${story.slug}`} target="_blank" rel="noopener" className="btn btn-quiet">
                <Icon name="out" size={16} />
                {en ? "On the site" : "На сайта"}
              </a>
            )}
            <button
              type="button"
              className="btn btn-quiet btn-danger"
              onClick={async () => {
                const isGone = await remove(deleteQuestion(story.title.bg, lang), () => deleteStory(story.id));
                if (isGone) await navigate("/admin/news");
              }}
            >
              <Icon name="trash" size={16} />
              {en ? "Delete" : "Изтрий"}
            </button>
          </PageHead>
          <NewsForm key={story.id} lang={lang} story={story} onSaved={(saved) => change(() => saved)} />
        </section>
      );
    }
  }
}
