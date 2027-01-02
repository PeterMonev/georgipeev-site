import type { PhotoItem } from "../../api/types";

/** One photograph on the wall, and its place in the whole exhibition. */
export type Hung = { photo: PhotoItem; index: number; ratio: number };

/**
 * One row. sum is how many times wider than tall the row is when its pictures
 * stand side by side at the same height, which is all the stylesheet needs to
 * know to size it.
 */
export type Row = { photos: Hung[]; sum: number; lean: "left" | "right" };

/**
 * A way of hanging.
 *
 * rhythm is how much goes next to each other, row after row, in the same unit
 * as sum: 1.5 is one ordinary photograph with a wall to itself, 4.4 is three
 * of them. The order matters more than the numbers: loud, quiet, loud. most is
 * how many may share a row at all, whatever their shape.
 */
export type Hanging = { rhythm: number[]; most: number };

export const WIDE: Hanging = { rhythm: [1.5, 3, 1.5, 4.4, 2.3], most: 4 };
/** On a phone most pictures get the whole width, and two upright ones share it. */
export const NARROW: Hanging = { rhythm: [1.5], most: 2 };

/**
 * Hangs the photographs, in the order Georgi put them in.
 *
 * Nothing is cropped and nothing is moved: a row simply takes photographs for
 * as long as the next one brings it closer to the width it is meant to have.
 * That is why it works for one picture and for sixty, upright or not. A row
 * left short at the end stays short, as the last wall of any exhibition does.
 */
export function arrange(photos: PhotoItem[], { rhythm, most }: Hanging): Row[] {
  const rows: Row[] = [];

  photos.forEach((photo, index) => {
    const ratio = photo.width / photo.height;
    const row = rows.at(-1);
    const target = rhythm[(rows.length - 1) % rhythm.length];

    if (row !== undefined && row.photos.length < most && Math.abs(row.sum + ratio - target) < Math.abs(row.sum - target)) {
      row.photos.push({ photo, index, ratio });
      row.sum += ratio;
    } else {
      rows.push({ photos: [{ photo, index, ratio }], sum: ratio, lean: rows.length % 4 < 2 ? "left" : "right" });
    }
  });

  return rows;
}
