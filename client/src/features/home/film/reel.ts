/**
 * A strip of pictures that can be wound to any point.
 *
 * A picture is in one of three states here, because they cost very differently.
 * As a file it is small, and all of them stay. Unpacked it is a hundred times
 * larger, and unpacking is slow, so it is done away from the main thread, for
 * the nearest ones only and a few at a time. And then it is hung, which here
 * means handed to the graphics card, one picture in a frame at the most: it is
 * the one step that the page has to wait for.
 */
export type Reel<T> = {
  /** Begins fetching: the whole strip roughly first, then the gaps in it. */
  load: () => void;
  /** Gets the pictures around this point ready, and lets go of the rest. */
  wind: (index: number) => void;
  /** Hangs the nearest picture that is waiting. False when none is. */
  tend: () => boolean;
  /** The picture at this very point, if it is there. */
  at: (index: number) => T | null;
  /** That one, or else the closest there is so far. */
  near: (index: number) => T | null;
  /** Whether the whole strip is hung. */
  isWhole: () => boolean;
  /** Lets go of every picture, but not of the files: they can be hung again. */
  rest: () => void;
  close: () => void;
};

/** How many are unpacked at once. More would only crowd a busy processor. */
const HANDS = 3;

/** A picture that is unpacked. Either kind has to be closed after use. */
export type Unpacked = ImageBitmap | VideoFrame;

/**
 * Unpacks a file away from the main thread.
 *
 * Where the browser has a decoder to offer, a picture comes out of it as a
 * frame of video does, and the graphics card takes it in a seventh of the time
 * that it needs for a bitmap. On a fast screen that is the difference between
 * half of the time there is for a frame and next to none of it.
 */
async function open(file: Blob): Promise<Unpacked> {
  if ("ImageDecoder" in window) {
    try {
      const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
      try {
        return (await decoder.decode()).image;
      } finally {
        decoder.close();
      }
    } catch {
      // Not this kind of file, or not today. The ordinary way is still there.
    }
  }
  return createImageBitmap(file);
}

export function createReel<T>({
  address,
  length,
  keep,
  hang,
  take,
  lanes = 4,
  circular = false,
}: {
  address: (index: number) => string;
  length: number;
  /** How many pictures to keep on either side of the current one. */
  keep: number;
  hang: (picture: Unpacked) => T;
  take: (picture: T) => void;
  lanes?: number;
  /** Whether the end leads back to the beginning. */
  circular?: boolean;
}): Reel<T> {
  const files = new Map<number, Blob>();
  const waiting = new Map<number, Unpacked>();
  const hung = new Map<number, T>();
  const unpacking = new Set<number>();
  const quit = new AbortController();
  let here = 0;
  let begun = false;
  let resting = false;

  const between = (a: number, b: number) => {
    const straight = Math.abs(a - b);
    return circular ? Math.min(straight, length - straight) : straight;
  };
  const wanted = (index: number) => !resting && between(index, here) <= keep;

  function closest(indexes: Iterable<number>, to: number): number | null {
    let best: number | null = null;
    for (const index of indexes) if (best === null || between(index, to) < between(best, to)) best = index;
    return best;
  }

  function* packed() {
    for (const index of files.keys()) {
      if (wanted(index) && !hung.has(index) && !waiting.has(index) && !unpacking.has(index)) yield index;
    }
  }

  /** Unpacks what is nearest, and goes on to the next when that is done. */
  function unpack() {
    while (unpacking.size < HANDS && !quit.signal.aborted) {
      const index = closest(packed(), here);
      if (index === null) return;

      unpacking.add(index);
      open(files.get(index)!)
        .then((bitmap) => {
          // The reel may have been wound on, or closed, while this was unpacked.
          if (quit.signal.aborted || !wanted(index)) bitmap.close();
          else waiting.set(index, bitmap);
        })
        // A file that is not a picture is one fewer picture, nothing more.
        .catch(() => files.delete(index))
        .finally(() => {
          unpacking.delete(index);
          unpack();
        });
    }
  }

  function letGo() {
    for (const [index, bitmap] of waiting) {
      if (wanted(index)) continue;
      bitmap.close();
      waiting.delete(index);
    }
    for (const [index, picture] of hung) {
      if (wanted(index)) continue;
      take(picture);
      hung.delete(index);
    }
  }

  async function lane(queue: number[]) {
    for (let index = queue.shift(); index !== undefined; index = queue.shift()) {
      if (quit.signal.aborted) return;
      try {
        // Behind everything else the page is waiting for: the poster is already
        // on the screen, and the words and photographs are not.
        const response = await fetch(address(index), { signal: quit.signal, priority: "low" });
        if (!response.ok) continue;
        files.set(index, await response.blob());
        unpack();
      } catch {
        // Offline, or the page was left. What has arrived is enough to show.
      }
    }
  }

  return {
    load() {
      if (begun) return;
      begun = true;
      const queue = coarseFirst(length);
      for (let i = 0; i < lanes; i++) void lane(queue);
    },

    wind(index) {
      const to = Math.round(index);
      if (to === here && !resting) return;
      here = to;
      resting = false;
      letGo();
      unpack();
    },

    tend() {
      const index = closest(waiting.keys(), here);
      if (index === null) return false;
      const bitmap = waiting.get(index)!;
      waiting.delete(index);
      hung.set(index, hang(bitmap));
      bitmap.close();
      return true;
    },

    at: (index) => hung.get(index) ?? null,

    near(index) {
      const best = closest(hung.keys(), index);
      return best === null ? null : hung.get(best)!;
    },

    isWhole: () => hung.size === length,

    rest() {
      if (resting) return;
      resting = true;
      letGo();
    },

    close() {
      quit.abort();
      resting = true;
      letGo();
      files.clear();
    },
  };
}

/**
 * Every sixteenth, then every eighth between them, and so on down to all.
 *
 * Someone who scrolls at once sees the whole film jerkily instead of the first
 * second of it smoothly, and it sharpens under them as they watch.
 */
export function coarseFirst(length: number): number[] {
  const order = new Set<number>([0, length - 1]);
  for (let step = 16; step >= 1; step /= 2) {
    for (let i = 0; i < length; i += step) order.add(i);
  }
  return [...order];
}
