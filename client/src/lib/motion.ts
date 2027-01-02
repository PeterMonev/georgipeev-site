/** The little arithmetic that everything moving on the site is made of. */

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** How far value has come from start to end, as 0 to 1. */
export const progress = (value: number, start: number, end: number) => clamp((value - start) / (end - start));

/**
 * Whether this person has asked their computer or phone for less movement.
 *
 * Read when it is needed rather than kept: it can be switched while the page
 * is open, and nothing here needs to hear about it sooner than the next use.
 */
export const wantsCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A mouse or a trackpad: something that can hover and points exactly. */
export const hasFinePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
