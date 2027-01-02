import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { updatePhoto } from "../../../api/adminPhotos";
import type { Lang, Localized, PhotoAdminItem } from "../../../api/types";
import f from "../../../styles/adminForm.module.css";
import { describeFailure } from "../ui/describeFailure";
import { Icon } from "../ui/Icon";
import { useNotify, useUnsavedChanges } from "../ui/useAdmin";
import styles from "./PhotosAdmin.module.css";

/** How long the fingers rest before what they wrote is sent. */
const pause = 1500;

/**
 * All the descriptions on one page, to be written one after another without
 * opening forty pictures. Each is saved by itself: when its box is left, after
 * a short rest, and when the page is, because the back button asks nobody. Only
 * one that could not be saved is worth a question before leaving.
 */
export function PhotoWords({
  lang,
  photos,
  change,
}: {
  lang: Lang;
  photos: PhotoAdminItem[];
  change: (edit: (photos: PhotoAdminItem[]) => PhotoAdminItem[]) => void;
}) {
  // Those without a description first. Decided once, when the page is opened:
  // a row that jumped away as soon as it was filled in would take the next
  // box from under the fingers.
  const [order] = useState(() =>
    [...photos].sort((x, y) => Number(x.alt.bg !== "") - Number(y.alt.bg !== "")).map((photo) => photo.id),
  );
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  useUnsavedChanges(failed.size > 0);

  const rows = [
    ...order.flatMap((id) => photos.find((photo) => photo.id === id) ?? []),
    ...photos.filter((photo) => !order.includes(photo.id)),
  ];

  return (
    <ul className={styles.words}>
      {rows.map((photo) => (
        <Words
          key={photo.id}
          lang={lang}
          photo={photo}
          onSaved={(saved) => change((all) => all.map((p) => (p.id === saved.id ? saved : p)))}
          hasFailed={failed.has(photo.id)}
          onFailed={(hasFailed) =>
            setFailed((current) => {
              if (current.has(photo.id) === hasFailed) return current;
              const next = new Set(current);
              if (!next.delete(photo.id)) next.add(photo.id);
              return next;
            })
          }
        />
      ))}
    </ul>
  );
}

function Words({
  lang,
  photo,
  onSaved,
  hasFailed,
  onFailed,
}: {
  lang: Lang;
  photo: PhotoAdminItem;
  onSaved: (photo: PhotoAdminItem) => void;
  /** The last attempt to save did not work, and the words are only here. */
  hasFailed: boolean;
  onFailed: (hasFailed: boolean) => void;
}) {
  const en = lang === "en";
  const id = useId();
  const notify = useNotify();
  const [alt, setAlt] = useState<Localized>(photo.alt);
  const [isJustSaved, setIsJustSaved] = useState(false);

  async function save() {
    const next = { bg: alt.bg.trim(), en: alt.en.trim() };
    if (next.bg === photo.alt.bg && next.en === photo.alt.en) {
      // Put back to what is stored already: nothing is waiting any more.
      onFailed(false);
      return;
    }

    try {
      onSaved(
        await updatePhoto(photo.id, {
          alt: next,
          focusX: photo.focusX,
          focusY: photo.focusY,
          isPublished: photo.isPublished,
        }),
      );
      setIsJustSaved(true);
      onFailed(false);
    } catch (caught: unknown) {
      onFailed(true);
      notify.bad(describeFailure(caught, lang).form?.join(" ") ?? (en ? "It was not saved." : "Не се записа."));
    }
  }

  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => void latest.current(), pause);
    return () => window.clearTimeout(timer);
  }, [alt]);

  // The row is being taken off the page, with whatever the clock above was
  // still waiting to send. A box that disappears is never said to be left.
  useEffect(() => {
    const words = latest;
    return () => void words.current();
  }, []);

  const box = (key: keyof Localized, label: string) => (
    <div>
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <input
        id={`${id}-${key}`}
        type="text"
        lang={key}
        value={alt[key]}
        maxLength={300}
        onChange={(event) => {
          setAlt({ ...alt, [key]: event.target.value });
          setIsJustSaved(false);
        }}
        onBlur={() => void save()}
        onKeyDown={(event) => {
          // Enter goes on to the next box, and leaving this one saves it.
          if (event.key !== "Enter") return;
          const boxes = [...(event.currentTarget.closest("ul")?.querySelectorAll("input") ?? [])];
          const next = boxes[boxes.indexOf(event.currentTarget) + 1];
          if (next === undefined) event.currentTarget.blur();
          else next.focus();
        }}
        placeholder={key === "bg" ? "Какво се вижда?" : "What is in it?"}
      />
    </div>
  );

  return (
    <li>
      <Link to={`/admin/photos/${photo.id}`}>
        <img
          src={photo.urls.small}
          alt={photo.alt.bg || (en ? "A picture without a description" : "Снимка без описание")}
          width={photo.width}
          height={photo.height}
          loading="lazy"
          style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
        />
      </Link>
      <div className={`${f.field} ${styles.boxes}`}>
        {box("bg", "БГ")}
        {box("en", "EN")}
      </div>
      <span className={styles.saved} data-shown={isJustSaved || hasFailed} role="status">
        {hasFailed && (
          <button type="button" className={styles.again} onClick={() => void save()}>
            {en ? "Not saved. Again" : "Не е записано. Пак"}
          </button>
        )}
        {isJustSaved && !hasFailed && (
          <>
            <Icon name="check" size={18} />
            {en ? "Saved" : "Записано"}
          </>
        )}
      </span>
    </li>
  );
}
