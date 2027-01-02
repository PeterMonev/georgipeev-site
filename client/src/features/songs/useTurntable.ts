import { useEffect, useSyncExternalStore } from "react";

/*
 * There is one turntable, so there is one record playing.
 *
 * Kept outside React because the sleeves do not know about each other: they
 * can be in different lists, on different pages, and none of them has a
 * parent whose business it would be. Whoever puts a record on takes the
 * previous one off, which is also what a visitor expects from two videos.
 */
let playing: string | null = null;
const listeners = new Set<() => void>();

function put(record: string | null) {
  playing = record;
  for (const tell of listeners) tell();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Whether there is anything on the turntable at all. */
export const useIsPlaying = () => useSyncExternalStore(subscribe, () => playing !== null);

/** Whether this record is the one on the turntable, and how to change that. */
export function useTurntable(record: string) {
  const isPlaying = useSyncExternalStore(subscribe, () => playing === record);

  // Leaving the page takes the record off. Without this, coming back would
  // find the song starting by itself, which nobody asked for the second time.
  useEffect(
    () => () => {
      if (playing === record) put(null);
    },
    [record],
  );

  return { isPlaying, play: () => put(record), stop: () => put(null) };
}
