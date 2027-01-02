import { expect, it } from "vitest";
import type { PhotoItem, PlacedPhoto, SiteView } from "../api/types";
import { mosaicOf, standingIn } from "./places";

const photo = (name: string, width: number, height: number): PhotoItem => ({
  alt: name,
  width,
  height,
  focusX: 0.5,
  focusY: 0.3,
  urls: { small: name, medium: name, large: name },
});

const gallery = [photo("a", 9, 16), photo("b", 16, 9), photo("c", 16, 9), photo("d", 9, 16), photo("e", 16, 9)];
const nothing: SiteView = { words: {}, photos: {} };
const chosen = (place: string, name: string): SiteView => ({
  words: {},
  photos: { [place]: { ...photo(name, 16, 9), id: name, alt: { bg: "Сцена", en: "" } } satisfies PlacedPhoto },
});

it("fills a spot from the gallery until a photograph is chosen for it", () => {
  expect(standingIn(nothing, "home.wide", gallery, "bg")?.alt).toBe("b");
  expect(standingIn(nothing, "home.tall", gallery, "bg")?.alt).toBe("d");
  expect(standingIn(nothing, "about.portrait", gallery, "bg")?.alt).toBe("a");
  expect(standingIn(nothing, "contact.photo", gallery, "bg")?.alt).toBe("c");
});

it("shows the chosen photograph, even one that is not in the gallery", () => {
  expect(standingIn(chosen("about.portrait", "z"), "about.portrait", gallery, "en")).toMatchObject({
    alt: "Сцена",
    urls: { small: "z" },
  });
});

it("moves the others over when one is chosen for the mosaic, and shows none of them twice", () => {
  expect(mosaicOf(nothing, gallery, "bg").map((one) => one.urls.small)).toEqual(["b", "c", "e", "a", "d"]);
  expect(mosaicOf(chosen("home.2", "e"), gallery, "bg").map((one) => one.urls.small)).toEqual(["b", "e", "c", "a", "d"]);
});
