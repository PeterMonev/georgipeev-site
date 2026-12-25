import { useEffect, useState } from "react";
import { getSongs } from "../../api/songs";
import type { Lang, SongItem } from "../../api/types";

export type SongsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; songs: SongItem[] };

type Answer = { lang: Lang; state: SongsState };

export function useSongs(lang: Lang): SongsState {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getSongs(lang, controller.signal)
      .then((songs) => setAnswer({ lang, state: { status: "ready", songs } }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setAnswer({ lang, state: { status: "error" } });
      });

    return () => controller.abort();
  }, [lang]);

  // Worked out, not stored: "no answer yet for the language being asked about".
  return answer === null || answer.lang !== lang ? { status: "loading" } : answer.state;
}
