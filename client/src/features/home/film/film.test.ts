import { describe, expect, it } from "vitest";
import { shapeFor } from "./projector";
import { coarseFirst } from "./reel";
import { filmAt, SCORE, within } from "./score";
import tall from "./tall.json";
import wide from "./wide.json";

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
    expect(SCORE.photo[1]).toBeLessThan(SCORE.next[0]);
    expect(within([0.2, 0.4], 0.1)).toBe(0);
    expect(within([0.2, 0.4], 0.5)).toBe(1);
  });
});

describe.each([
  ["wide", wide],
  ["tall", tall],
] as const)("the %s film", (_, film) => {
  it("knows where the label is in every picture", () => {
    expect(film.label).toHaveLength(film.frames);
  });

  it("ends looking straight down at the middle of the label", () => {
    const [x, y] = film.label[film.frames - 1];
    expect(x).toBeCloseTo(film.width / film.height / 2, 2);
    expect(y).toBeCloseTo(0.5, 2);
  });
});

it("chooses the film by the shape of the screen", () => {
  expect(shapeFor(390, 844)).toBe("tall");
  expect(shapeFor(844, 390)).toBe("wide");
  expect(shapeFor(1440, 900)).toBe("wide");
});
