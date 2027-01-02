import type { PhotoItem } from "../../api/types";

/**
 * The first upright photograph, in the order Georgi has put them in, or the
 * first of all when none is upright. A second place to upload a portrait would
 * be a second place to forget to.
 */
export const choosePortrait = (photos: readonly PhotoItem[]): PhotoItem | undefined =>
  photos.find((photo) => photo.height > photo.width) ?? photos[0];
