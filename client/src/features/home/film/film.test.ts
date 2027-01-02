import { describe, expect, it } from "vitest";
import server from "../../../../../GeorgiPeev.Web/Features/Seo/PageMetaResolver.cs?raw";
import { poster, shapeFor } from "./projector";
import { coarseFirst } from "./reel";
import { filmAt, SCORE, within } from "./score";
import tall from "./tall.json";
import wide from "./wide.json";

const PICTURES = new Set(Object.keys(import.meta.glob("../../../../public/art/film/**/*.webp", { query: "?url" }))
  .map((path) => path.slice(path.indexOf("/art/film/"))));

describe("the order the film is fetched in", () => {
  it("asks for every picture once", () => {
    const order = coarseFirst(96);
    expect(order).toHaveLength(96);
    expect(new Set(order).size).toBe(96);
    expect(Math.max(...order)).toBe(95);
  });

  it("has the whole of it, roughly, after the first few", () => {
    const first = coarseFirst(96).slice(0, 7).sort((a, b) => a - b);
    const gaps = first.slice(1).map((at, i) => at - first[i]);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(16);
  });
});

describe("the score", () => {
  it("runs the film from its beginning to its end and never backwards", () => {
    expect(filmAt(0)).toBe(0);
    expect(filmAt(1)).toBe(1);
    for (let at = 0; at < 1; at += 0.01) {
      expect(filmAt(at + 0.01)).toBeGreaterThanOrEqual(filmAt(at));
    }
  });

  it("has one thing said at a time", () => {
    expect(SCORE.name[1]).toBeLessThan(SCORE.words[0]);
    expect(SCORE.wordsGone[1]).toBeLessThan(SCORE.photo[0]);
    expect(SCORE.photo[1]).toBeLessThan(SCORE.last[0]);
    expect(within([0.2, 0.4], 0.1)).toBe(0);
    expect(within([0.2, 0.4], 0.5)).toBe(1);
  });
});

describe.each([
  ["wide", wide],
  ["tall", tall],
] as const)("the %s film", (shape, film) => {
  it("is whole, and there is no other beside it", () => {
    const strip = (name: string, length: number) =>
      Array.from({ length }, (_, i) => `/art/film/${film.edition}/${shape}/${name}-${String(i).padStart(3, "0")}.webp`);
    const ours = [...PICTURES].filter((path) => path.includes(`/${shape}/`)).sort();
    const motion = `/art/film/${film.edition}/${shape}/motion.webp`;
    expect(ours).toEqual([...strip("loop", film.loop.frames), motion, ...strip("ride", film.frames)]);
  });

  it("knows where the label is in every picture", () => {
    expect(film.label).toHaveLength(film.frames);
  });

  it("knows how far everything goes between every two pictures", () => {
    const { reach, columns, across, down, width, height } = film.motion;
    expect(reach).toHaveLength(film.frames - 1);
    expect(width).toBe(columns * 2 * across);
    expect(height).toBe(Math.ceil((film.frames - 1) / columns) * down);
  });

  it("ends looking straight down at the middle of the label", () => {
    const [x, y] = film.label[film.frames - 1];
    expect(x).toBeCloseTo(film.width / film.height / 2, 2);
    expect(y).toBeCloseTo(0.5, 2);
  });
});

// The server sends the first picture along with the page, before any script has
// run to say which edition of the film this is, so it knows the address by heart.
it("is asked for by the server under the address it has", () => {
  const named = [...server.matchAll(/\/art\/film\/[^"]+\.webp/g)].map(([path]) => path);
  expect(named).toEqual([poster("wide"), poster("tall")]);
  for (const path of named) expect(PICTURES).toContain(path);
});

it("chooses the film by the shape of the screen", () => {
  expect(shapeFor(390, 844)).toBe("tall");
  expect(shapeFor(844, 390)).toBe("wide");
  expect(shapeFor(1440, 900)).toBe("wide");
});
