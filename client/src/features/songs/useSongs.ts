import { getSongs } from "../../api/songs";
import type { Lang, SongItem } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

export type SongsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; songs: SongItem[] };

/** The songs, in the order Georgi put them. */
export function useSongs(lang: Lang): SongsState {
  const answer = useAnswer(`songs ${lang}`, (signal) => getSongs(lang, signal));
  return answer.status === "ready" ? { status: "ready", songs: answer.data } : answer;
}
