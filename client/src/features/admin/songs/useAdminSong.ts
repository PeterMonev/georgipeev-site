import { useEffect, useState } from "react";
import { getAdminSong } from "../../../api/adminSongs";
import { ApiError } from "../../../api/client";
import type { SongAdminDetail } from "../../../api/types";

export type AdminSongState =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "error" }
  | { status: "ready"; song: SongAdminDetail };

/** An answer, together with what it was an answer to. */
type Answer = { id: string; state: AdminSongState };

/** One song for the edit form, keyed by id — the same shape as the others. */
export function useAdminSong(id: string | undefined): AdminSongState {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    // Inside the effect, not above it: hooks must run in the same order on
    // every render, and an early return before useEffect would break that.
    if (id === undefined) return;

    const controller = new AbortController();

    getAdminSong(id, controller.signal)
      .then((song) => setAnswer({ id, state: { status: "ready", song } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        setAnswer({
          id,
          state:
            error instanceof ApiError && error.status === 404
              ? { status: "notFound" }
              : { status: "error" },
        });
      });

    return () => controller.abort();
  }, [id]);

  if (id === undefined) return { status: "notFound" };

  return answer === null || answer.id !== id ? { status: "loading" } : answer.state;
}
