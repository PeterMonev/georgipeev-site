import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { PageHead } from "../ui/PageHead";
import { NewsForm } from "./NewsForm";

export function NewStoryPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  usePageTitle(en ? "New story" : "Нова новина", lang);

  return (
    <section>
      <PageHead
        back={{ to: "/admin/news", label: en ? "News" : "Новини" }}
        title={en ? "New story" : "Нова новина"}
      />
      <NewsForm lang={lang} />
    </section>
  );
}
