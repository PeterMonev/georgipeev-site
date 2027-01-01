import { getUpcomingConcerts } from "../../api/concerts";
import type { ConcertListItem, Lang } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

export type ConcertsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; concerts: ConcertListItem[] };

/** The concerts still to come, soonest first. */
export function useConcerts(lang: Lang): ConcertsState {
  const answer = useAnswer(`concerts ${lang}`, (signal) => getUpcomingConcerts(lang, signal));
  return answer.status === "ready" ? { status: "ready", concerts: answer.data } : answer;
}
