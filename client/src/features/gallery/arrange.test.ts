import { describe, expect, it } from "vitest";
import type { PhotoItem } from "../../api/types";
import { arrange, NARROW, WIDE } from "./arrange";

const photo = (width: number, height: number) => ({ width, height }) as PhotoItem;
const lying = photo(1500, 1000);
const standing = photo(1000, 1500);

describe("arrange", () => {
  it("keeps every photograph, in its order", () => {
    const photos = [lying, standing, standing, lying, lying, standing, lying, lying, standing, lying, standing];

    const hung = arrange(photos, WIDE).flatMap((row) => row.photos.map((place) => place.index));

    expect(hung).toEqual(photos.map((_, index) => index));
  });

  it("leaves no row that is a giant or a stamp beside the others", () => {
    for (let count = 4; count <= 40; count++) {
      const photos = Array.from({ length: count }, (_, i) => (i % 3 === 1 ? standing : lying));

      for (const row of arrange(photos, WIDE)) {
        expect(row.sum).toBeGreaterThan(WIDE / 2);
        expect(row.sum).toBeLessThan(WIDE * 1.7);
      }
    }
  });

  it("gives a lying one the whole width of a phone, and lets two upright ones share it", () => {
    const rows = arrange([lying, standing, standing, lying], NARROW);

    expect(rows.map((row) => row.photos.length)).toEqual([1, 2, 1]);
  });

  it("hangs one, and none", () => {
    expect(arrange([standing], WIDE)).toHaveLength(1);
    expect(arrange([], WIDE)).toEqual([]);
  });
});
