import { clamp, lerp } from "../../../lib/motion";

/**
 * When everything happens, as parts of the way through the scroll.
 *
 * Kept in one place because the camera, the words and the picture that opens
 * out of the label all have to agree, and because this is the page anyone
 * changing the pace of it will want to be looking at.
 */
export const SCORE = {
  /** The name leaves as the camera starts down. */
  name: [0.015, 0.1],
  /** The sentence lights up word by word while the needle is in the groove. */
  words: [0.24, 0.47],
  wordsGone: [0.53, 0.6],
  /** The label turns into a photograph. */
  photo: [0.695, 0.765],
  /** What is said over the photograph, before the page goes on. */
  last: [0.86, 0.93],
} as const;

/** Scroll against film: where they part is where the camera lingers. */
const PACE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.1, 0.1],
  [0.24, 0.3],
  [0.54, 0.57],
  [0.68, 0.83],
  [0.86, 1],
  [1, 1],
];

/** How far the film has run when the page has been scrolled this far. */
export function filmAt(scroll: number): number {
  for (let i = 1; i < PACE.length; i++) {
    const [s0, f0] = PACE[i - 1];
    const [s1, f1] = PACE[i];
    if (scroll <= s1) return lerp(f0, f1, clamp((scroll - s0) / (s1 - s0)));
  }
  return 1;
}

/** 0 before the passage, 1 after it, and smoothly between in the middle. */
export function within([start, end]: readonly [number, number], scroll: number): number {
  const t = clamp((scroll - start) / (end - start));
  return t * t * (3 - 2 * t);
}
