import { getStory } from "../../api/news";
import type { NewsDetail, Lang } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

/**
 * Four states this time. "Not found" is not an error: nothing went wrong, the
 * address simply names a story that does not exist. Folding it into "error"
 * would make the page apologise for a working system.
 */
export type StoryState =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "error"; message: string }
  | { status: "ready"; story: NewsDetail };

export function useStory(slug: string | undefined, lang: Lang): StoryState {
  const answer = useAnswer(slug === undefined ? null : `story ${slug} ${lang}`, (signal) =>
    getStory(slug ?? "", lang, signal),
  );

  if (slug === undefined || (answer.status === "error" && answer.missing)) return { status: "notFound" };
  return answer.status === "ready" ? { status: "ready", story: answer.data } : answer;
}
