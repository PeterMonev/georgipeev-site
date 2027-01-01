import { getPhotos } from "../../api/photos";
import type { Lang, PhotoItem } from "../../api/types";
import { useAnswer } from "../../lib/useAnswer";

export type GalleryState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; photos: PhotoItem[] };

/** The photographs, in the order Georgi put them. */
export function useGallery(lang: Lang): GalleryState {
  const answer = useAnswer(`photos ${lang}`, (signal) => getPhotos(lang, signal));
  return answer.status === "ready" ? { status: "ready", photos: answer.data } : answer;
}
