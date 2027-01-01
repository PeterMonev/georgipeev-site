import { getNews } from "../../api/news";
import type { Lang, NewsListItem } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

export type NewsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; stories: NewsListItem[] };

/** The published stories, newest first. */
export function useNews(lang: Lang): NewsState {
  const answer = useAnswer(`news ${lang}`, (signal) => getNews(lang, signal));
  return answer.status === "ready" ? { status: "ready", stories: answer.data } : answer;
}
