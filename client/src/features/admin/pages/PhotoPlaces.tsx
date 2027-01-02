import { use, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { placePhoto } from "../../../api/site";
import type { Lang, PhotoAdminItem, PhotoItem } from "../../../api/types";
import { standingIn, type Place } from "../../../site/places";
import { SiteChangeContext, SiteContext } from "../../../site/siteContext";
import { UploadList } from "../photos/Uploads";
import { useUploads } from "../photos/useUploads";
import { inOneLine } from "../ui/describeFailure";
import { Icon } from "../ui/Icon";
import { useNotify } from "../ui/useAdmin";
import styles from "./Pages.module.css";

type Spot = { place: Place; shape: string; name: Record<Lang, string> };

/** The spots for a photograph on one page, each with what stands in it now. */
export function PhotoPlaces({
  lang,
  places,
  photos,
  onPhoto,
}: {
  lang: Lang;
  places: Spot[];
  photos: PhotoAdminItem[];
  onPhoto: (photo: PhotoAdminItem) => void;
}) {
  const en = lang === "en";
  const site = use(SiteContext);
  const change = use(SiteChangeContext);
  const notify = useNotify();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Spot | null>(null);

  // What the site itself would put in a spot that nothing was chosen for.
  const gallery = useMemo(
    () => photos.filter((photo) => photo.isPublished).map((photo): PhotoItem => ({ ...photo, alt: photo.alt.bg })),
    [photos],
  );

  async function put(place: Place, photo: PhotoAdminItem | null) {
    try {
      change(await placePhoto(place, photo?.id ?? null));
      dialog.current?.close();
      notify.ok(
        photo === null
          ? en ? "The site chooses it again." : "Сайтът пак си я избира сам."
          : en ? "It is on the site." : "Вече е на сайта.",
      );
    } catch (caught: unknown) {
      notify.bad(inOneLine(caught, lang));
    }
  }

  const uploads = useUploads(lang, (photo) => {
    onPhoto(photo);
    if (open !== null) void put(open.place, photo);
  });

  return (
    <>
      <ul className={styles.places}>
        {places.map((spot) => {
          const photo = standingIn(site, spot.place, gallery, lang);
          const chosen = site.photos[spot.place];

          return (
            <li key={spot.place} style={{ "--shape": spot.shape } as CSSProperties}>
              <button
                type="button"
                className={styles.spot}
                aria-label={`${spot.name[lang]}: ${en ? "change" : "смени"}`}
                onClick={() => {
                  setOpen(spot);
                  dialog.current?.showModal();
                }}
              >
                <span>{photo !== undefined && <Cut photo={photo} />}</span>
                <span className={styles.change}>
                  <Icon name="photos" size={16} />
                  {en ? "Change" : "Смени"}
                </span>
              </button>
              <strong>{spot.name[lang]}</strong>
              {chosen === undefined ? (
                <small>{en ? "The site chooses it from the gallery" : "Сайтът я избира от галерията"}</small>
              ) : (
                <small>
                  <Link to={`/admin/photos/${chosen.id}`}>{en ? "What is seen of it" : "Какво се вижда от нея"}</Link>
                  {" · "}
                  <button type="button" onClick={() => void put(spot.place, null)}>
                    {en ? "Let the site choose" : "Нека избира сайтът"}
                  </button>
                </small>
              )}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={en ? "Choose a photograph" : "Избери снимка"}
        onClose={() => setOpen(null)}
        onClick={(event) => {
          // A press on the shade around it lands on the dialog itself.
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        {open !== null && (
          <div>
            <header>
              <h2>{open.name[lang]}</h2>
              <button
                type="button"
                className={styles.close}
                aria-label={en ? "Close" : "Затвори"}
                onClick={() => dialog.current?.close()}
              >
                <Icon name="close" />
              </button>
            </header>

            <label className={styles.upload}>
              <Icon name="upload" size={22} />
              {en ? "Add a new one and put it here" : "Качи нова и я сложи тук"}
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  uploads.add([...(event.target.files ?? [])]);
                  event.target.value = "";
                }}
              />
            </label>
            <UploadList lang={lang} uploads={uploads.uploads} onRetry={uploads.retry} onDismiss={uploads.dismiss} />

            <ul className={styles.choices}>
              {photos.map((photo, i) => (
                <li key={photo.id}>
                  <button
                    type="button"
                    aria-pressed={site.photos[open.place]?.id === photo.id}
                    aria-label={photo.alt.bg || `${en ? "Picture" : "Снимка"} ${i + 1}`}
                    onClick={() => void put(open.place, photo)}
                  >
                    <Cut photo={photo} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </>
  );
}

/** A photograph cut to its box around what matters in it, as the site does. */
function Cut({ photo }: { photo: Pick<PhotoAdminItem, "urls" | "focusX" | "focusY" | "width" | "height"> }) {
  return (
    <img
      src={photo.urls.small}
      alt=""
      width={photo.width}
      height={photo.height}
      loading="lazy"
      draggable={false}
      style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
    />
  );
}
