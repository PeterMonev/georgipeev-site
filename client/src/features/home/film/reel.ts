/**
 * A strip of pictures that can be wound to any point.
 *
 * Two things are kept apart here because they cost very differently. The files
 * are small, and all of them stay. A picture ready to be drawn is a hundred
 * times larger -- six megabytes at 1600 by 900 -- so only the ones around the
 * current point are kept in that form, unpacked away from the main thread a
 * little before they are needed.
 */
export type Reel = {
  /** Begins fetching: the whole strip roughly first, then the gaps in it. */
  load: () => void;
  /** Gets the pictures around this point ready, and lets go of the rest. */
  wind: (index: number) => void;
  /** The picture at this point, or the closest one there is so far. */
  at: (index: number) => ImageBitmap | null;
  /** Whether this very picture is ready, and not merely one near it. */
  has: (index: number) => boolean;
  /** How many have arrived. */
  arrived: () => number;
  close: () => void;
};

export function createReel({
  address,
  length,
  keep,
  lanes = 4,
  circular = false,
}: {
  address: (index: number) => string;
  length: number;
  /** How many pictures to keep unpacked on either side of the current one. */
  keep: number;
  lanes?: number;
  /** Whether the end leads back to the beginning. */
  circular?: boolean;
}): Reel {
  const files = new Map<number, Blob>();
  const ready = new Map<number, ImageBitmap>();
  const unpacking = new Set<number>();
  const quit = new AbortController();
  let here = 0;
  let begun = false;

  const away = (index: number) => {
    const straight = Math.abs(index - here);
    return circular ? Math.min(straight, length - straight) : straight;
  };

  async function unpack(index: number) {
    const file = files.get(index);
    if (file === undefined || ready.has(index) || unpacking.has(index)) return;

    unpacking.add(index);
    try {
      const picture = await createImageBitmap(file);
      // The reel may have been wound on, or closed, while this was unpacked.
      if (quit.signal.aborted || away(index) > keep) picture.close();
      else ready.set(index, picture);
    } catch {
      // A file that is not a picture is one fewer picture, nothing more.
      files.delete(index);
    } finally {
      unpacking.delete(index);
    }
  }

  function wind(index: number) {
    here = Math.round(index);

    for (const [at, picture] of ready) {
      if (away(at) <= keep) continue;
      picture.close();
      ready.delete(at);
    }

    // While the strip still has gaps the nearest pictures may lie outside the
    // window, so it is the nearest files that are unpacked, however far.
    const wanted = [...files.keys()].filter((at) => away(at) <= keep);
    for (const at of wanted) void unpack(at);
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
        if (away(index) <= keep) void unpack(index);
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

    wind,

    at(index) {
      let best: ImageBitmap | null = null;
      let distance = Infinity;
      for (const [at, picture] of ready) {
        const straight = Math.abs(at - index);
        const d = circular ? Math.min(straight, length - straight) : straight;
        if (d < distance) {
          distance = d;
          best = picture;
        }
      }
      return best;
    },

    has: (index) => ready.has(index),
    arrived: () => files.size,

    close() {
      quit.abort();
      for (const picture of ready.values()) picture.close();
      ready.clear();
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
