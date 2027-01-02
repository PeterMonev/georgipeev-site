import type { PhotoItem } from "../../api/types";

/** One photograph on the wall, and its place in the whole exhibition. */
export type Hung = { photo: PhotoItem; index: number; ratio: number };

/** sum is how many times wider than tall the row is, all of it together. */
export type Row = { photos: Hung[]; sum: number };

/** How many times wider than tall a row should be: the smaller, the larger the pictures. */
export const WIDE = 4;
export const NARROW = 1.5;

/**
 * Hangs the photographs in rows that all reach from one edge to the other, in
 * the order Georgi put them in and with nothing cut off any of them.
 *
 * A row as wide as the page is as tall as its pictures make it, so the question
 * is only where one row ends and the next begins. Filling them one by one
 * leaves whatever remains for the last, which then is a single enormous
 * picture or a strip of stamps. So every way of dividing them is weighed, and
 * the one is taken whose rows are all closest to the height wanted.
 */
export function arrange(photos: readonly PhotoItem[], wanted: number): Row[] {
  const hung = photos.map((photo, index) => ({ photo, index, ratio: photo.width / photo.height }));
  // best[n]: the cheapest way to hang the first n, and where its last row begins.
  const best = [{ cost: 0, from: 0 }];

  for (let end = 1; end <= hung.length; end++) {
    let sum = 0;
    best[end] = { cost: Infinity, from: end - 1 };

    for (let from = end - 1; from >= 0; from--) {
      sum += hung[from].ratio;
      // Twice as tall is as bad as half as tall, which is what a logarithm says.
      const cost = best[from].cost + Math.log(sum / wanted) ** 2;
      if (cost < best[end].cost) best[end] = { cost, from };
      if (sum > wanted * 3) break;
    }
  }

  const rows: Row[] = [];
  for (let end = hung.length; end > 0; end = best[end].from) {
    const row = hung.slice(best[end].from, end);
    rows.unshift({ photos: row, sum: row.reduce((sum, { ratio }) => sum + ratio, 0) });
  }
  return rows;
}
