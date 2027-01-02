import { useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { deleteConcert, getAdminConcert } from "../../../api/adminConcerts";
import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { Icon } from "../ui/Icon";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { useLoad } from "../ui/useLoad";
import { useRemove } from "../ui/useRemove";
import { ConcertForm } from "./ConcertForm";
import { deleteQuestion } from "./deleteQuestion";

export function EditConcertPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const remove = useRemove(lang);
  const { state, reload, change } = useLoad(useCallback((signal: AbortSignal) => getAdminConcert(id, signal), [id]));
  usePageTitle(state.status === "ready" ? state.data.venue.bg : en ? "Concert" : "Концерт", lang);

  const back = { to: "/admin/concerts", label: en ? "Concerts" : "Концерти" };

  switch (state.status) {
    case "loading":
      return (
        <section>
          <PageHead back={back} title={en ? "Concert" : "Концерт"} />
          <Skeleton lang={lang} rows={3} shape="block" />
        </section>
      );

    case "notFound":
      return (
        <section>
          <PageHead back={back} title={en ? "Concert" : "Концерт"} />
          <Empty icon="concerts" title={en ? "There is no such concert" : "Няма такъв концерт"}>
            {en ? "It has probably been deleted." : "Сигурно вече е изтрит."}
          </Empty>
        </section>
      );

    case "error":
      return <LoadError lang={lang} onRetry={reload} />;

    case "ready": {
      const concert = state.data;

      return (
        <section>
          <PageHead back={back} title={concert.venue.bg}>
            {concert.isPublished && (
              <a href={`/concerts/${concert.slug}`} target="_blank" rel="noopener" className="btn btn-quiet">
                <Icon name="out" size={16} />
                {en ? "On the site" : "На сайта"}
              </a>
            )}
            {concert.isPublished && (
              /* What Facebook and Viber show beside the link, for a post of his
                 own. The version is there so that an edited concert does not
                 come back from the browser's cache as it was. */
              <a
                href={`/concerts/${concert.slug}/ticket.jpg?v=${concert.version}`}
                download={`${concert.slug}.jpg`}
                className="btn btn-quiet"
              >
                <Icon name="photos" size={16} />
                {en ? "Ticket picture" : "Снимка на билета"}
              </a>
            )}
            <Link to={`/admin/concerts/new?from=${concert.id}`} className="btn btn-quiet">
              <Icon name="copy" size={16} />
              {en ? "Use again" : "Същото на нова дата"}
            </Link>
            <button
              type="button"
              className="btn btn-quiet btn-danger"
              onClick={async () => {
                const isGone = await remove(deleteQuestion(concert.venue.bg, concert.city.bg, lang), () =>
                  deleteConcert(concert.id),
                );
                if (isGone) await navigate("/admin/concerts");
              }}
            >
              <Icon name="trash" size={16} />
              {en ? "Delete" : "Изтрий"}
            </button>
          </PageHead>
          {/* Keyed by id: changing the address builds a fresh form rather than
              showing the old values under the new one. */}
          <ConcertForm key={concert.id} lang={lang} concert={concert} onSaved={(saved) => change(() => saved)} />
        </section>
      );
    }
  }
}
