import { use, useCallback } from "react";
import type { Lang, PhotoItem, SiteView } from "../api/types";
import { SiteContext } from "./siteContext";

/** The five pictures of the gallery on the home page, the large one first. */
export const MOSAIC = ["home.1", "home.2", "home.3", "home.4", "home.5"] as const;

/** Every spot that holds one particular photograph. Mirrors SiteCatalog.Places. */
export type Place =
  | "home.wide"
  | "home.tall"
  | (typeof MOSAIC)[number]
  | "about.portrait"
  | "contact.photo"
  | "search.share";

type Photos = readonly PhotoItem[];

/** While the gallery is on its way. One and the same, so that nothing is worked out again. */
export const NO_PHOTOS: Photos = [];

const isLying = (photo: PhotoItem) => photo.width > photo.height;

function chosenFor(site: SiteView, place: Place, lang: Lang): PhotoItem | undefined {
  const photo = site.photos[place];
  return photo && { ...photo, alt: photo.alt[lang] || photo.alt.bg };
}

/**
 * The chosen ones in their places and the rest filled from the gallery. They
 * are cut to one shape there, so the ones that already have it go first.
 */
export function mosaicOf(site: SiteView, photos: Photos, lang: Lang): PhotoItem[] {
  const chosen = MOSAIC.map((place) => chosenFor(site, place, lang));
  const taken = new Set(chosen.map((photo) => photo?.urls.small));
  const others = [...photos.filter(isLying), ...photos.filter((photo) => !isLying(photo))].filter(
    (photo) => !taken.has(photo.urls.small),
  );
  const shown = chosen.map((photo) => photo ?? others.shift()).filter((photo) => photo !== undefined);

  return shown.length < MOSAIC.length ? shown.slice(0, 3) : shown;
}

/** What stands in a spot: the photograph chosen for it, or one that suits it. */
export function standingIn(site: SiteView, place: Place, photos: Photos, lang: Lang): PhotoItem | undefined {
  const chosen = chosenFor(site, place, lang);
  if (chosen !== undefined) return chosen;

  const lying = photos.filter(isLying);
  const upright = photos.filter((photo) => photo.height > photo.width);

  switch (place) {
    case "home.wide":
      return lying[0] ?? photos[0];
    // The second of the upright ones: the first stands beside his story,
    // further down the same page.
    case "home.tall":
      return upright[1] ?? upright[0] ?? photos[0];
    case "about.portrait":
      return upright[0] ?? photos[0];
    // The second as well: the first has filled the screen on the home page.
    case "contact.photo":
      return lying[1] ?? lying[0];
    case "search.share":
      return photos[0];
    default:
      return mosaicOf(site, photos, lang)[MOSAIC.indexOf(place)];
  }
}

/** The same for a page, which has the gallery and wants a photograph. */
export function usePlaces(photos: Photos, lang: Lang): (place: Place) => PhotoItem | undefined {
  const site = use(SiteContext);
  return useCallback((place) => standingIn(site, place, photos, lang), [site, photos, lang]);
}
