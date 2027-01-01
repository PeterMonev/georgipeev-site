import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { getAdminConcert } from "../../../api/adminConcerts";
import type { Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { PageHead } from "../ui/PageHead";
import { LoadError, Skeleton } from "../ui/States";
import { useLoad } from "../ui/useLoad";
import { ConcertForm } from "./ConcertForm";

/** A blank form, or with ?from= one filled in from a concert there has been. */
export function NewConcertPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const [params] = useSearchParams();
  const from = params.get("from");
  usePageTitle(en ? "New concert" : "Нов концерт", lang);

  return (
    <section>
      <PageHead
        back={{ to: "/admin/concerts", label: en ? "Concerts" : "Концерти" }}
        title={en ? "New concert" : "Нов концерт"}
      />
      {from === null ? <ConcertForm lang={lang} /> : <FromAnother key={from} id={from} lang={lang} />}
    </section>
  );
}

function FromAnother({ id, lang }: { id: string; lang: Lang }) {
  const { state, reload } = useLoad(useCallback((signal: AbortSignal) => getAdminConcert(id, signal), [id]));

  switch (state.status) {
    case "loading":
      return <Skeleton lang={lang} rows={3} shape="block" />;
    case "error":
      return <LoadError lang={lang} onRetry={reload} />;
    case "notFound":
      // The one it was to be made from is gone; a blank form still works.
      return <ConcertForm lang={lang} />;
    case "ready":
      return <ConcertForm lang={lang} like={state.data} />;
  }
}
