import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Horn } from "../../components/things/Horn";
import { usePageTitle } from "../../lib/usePageTitle";
import { Failure, Notice } from "../../components/Notice";
import { Stories } from "./Stories";
import { useNews } from "./useNews";
import { useWords } from "../../site/useWords";
import { Waiting } from "../../components/Waiting";

/** Everything there is to read, the newest first. */
export function NewsList({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const state = useNews(lang);
  usePageTitle(t("site.news"), lang);

  return (
    <section>
      <PageHead
        title={t("site.news")}
        lede={t("news.intro")}
        thing={<Horn />}
      />

      {state.status === "loading" && <Waiting lang={lang} />}

      {state.status === "error" && (
        <Failure lang={lang}>{t("other.failed")}</Failure>
      )}

      {state.status === "ready" && state.stories.length === 0 && (
        <Notice
          actions={
            <Link to="/concerts" className="btn">
              {t("site.concerts")}
            </Link>
          }
        >
          {t("news.empty")}
        </Notice>
      )}

      {state.status === "ready" && state.stories.length > 0 && (
        <Stories stories={state.stories} lang={lang} />
      )}
    </section>
  );
}
