import { getConcert } from "../../api/concerts";
import type { ConcertDetail, Lang } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

/**
 * Four states this time. "Not found" is not an error: nothing went wrong, the
 * address simply names a concert that does not exist. Folding it into "error"
 * would make the page apologise for a working system.
 */
export type ConcertState =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "error"; message: string }
  | { status: "ready"; concert: ConcertDetail };

export function useConcert(slug: string | undefined, lang: Lang): ConcertState {
  const answer = useAnswer(slug === undefined ? null : `concert ${slug} ${lang}`, (signal) =>
    getConcert(slug ?? "", lang, signal),
  );

  if (slug === undefined || (answer.status === "error" && answer.missing)) return { status: "notFound" };
  return answer.status === "ready" ? { status: "ready", concert: answer.data } : answer;
}
