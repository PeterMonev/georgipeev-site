import { Thing } from "../../../components/things/Thing";
import { useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { deletePhoto, listAdminPhotos, publishPhotos, reorderPhotos } from "../../../api/adminPhotos";
import type { Lang, PhotoAdminItem } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { inOneLine } from "../ui/describeFailure";
import { Icon } from "../ui/Icon";
import { Segments } from "../ui/ListTools";
import { PageHead } from "../ui/PageHead";
import { LoadError, Skeleton } from "../ui/States";
import { useAsk, useNotify } from "../ui/useAdmin";
import { useLoad } from "../ui/useLoad";
import { useReorder } from "../ui/useReorder";
import { useSegment } from "../ui/useSegment";
import styles from "./PhotosAdmin.module.css";
import { PhotoWords } from "./PhotoWords";
import { UploadList, UploadZone } from "./Uploads";
import { useUploads } from "./useUploads";

type Change = (edit: (photos: PhotoAdminItem[]) => PhotoAdminItem[]) => void;

export function PhotosPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload, change } = useLoad(listAdminPhotos);
  const [part, setPart] = useSegment(["order", "words"] as const);
  const [isChoosing, setIsChoosing] = useState(false);
  const add = useCallback((photo: PhotoAdminItem) => change((photos) => [...photos, photo]), [change]);
  const uploads = useUploads(lang, add);
  usePageTitle(en ? "Pictures" : "Снимки", lang);

  const photos = state.status === "ready" ? state.data : [];
  const silent = photos.filter((photo) => photo.alt.bg === "").length;

  return (
    <section>
      <PageHead title={en ? "Pictures" : "Снимки"} thing={<Thing name="lens" sizes="340px" />}>
        {photos.length > 1 && part === "order" && (
          <button
            type="button"
            className="btn btn-quiet"
            aria-pressed={isChoosing}
            onClick={() => setIsChoosing(!isChoosing)}
          >
            <Icon name={isChoosing ? "close" : "check"} size={16} />
            {isChoosing ? (en ? "Done" : "Готово") : en ? "Choose several" : "Избери няколко"}
          </button>
        )}
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} rows={8} shape="tile" />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && (
        <>
          <UploadZone lang={lang} isFirst={photos.length === 0 && uploads.uploads.length === 0} onFiles={uploads.add} />
          <UploadList lang={lang} uploads={uploads.uploads} onRetry={uploads.retry} onDismiss={uploads.dismiss} />

          {photos.length > 0 && (
            <div className={a.tools}>
              <Segments
                label={en ? "What to do" : "Какво ще правим"}
                shown={part}
                onShow={(next) => {
                  setPart(next);
                  setIsChoosing(false);
                }}
                segments={[
                  { key: "order", label: en ? "Order" : "Подредба", count: photos.length },
                  { key: "words", label: en ? "Without words" : "Без описание", count: silent },
                ]}
              />
              <p className={styles.hint}>
                {part === "order"
                  ? en
                    ? "This is how the gallery is arranged. Hold the dots to drag."
                    : "Така са наредени в галерията. Хвани точките и дръпни."
                  : en
                    ? "A few words each. They are saved by themselves."
                    : "По няколко думи на снимка. Записват се сами."}
              </p>
            </div>
          )}

          {photos.length > 0 && part === "order" && (
            <Grid
              lang={lang}
              photos={photos}
              change={change}
              isChoosing={isChoosing}
              onDone={() => setIsChoosing(false)}
              onLost={reload}
            />
          )}
          {photos.length > 0 && part === "words" && <PhotoWords lang={lang} photos={photos} change={change} />}
        </>
      )}
    </section>
  );
}

function Grid({
  lang,
  photos,
  change,
  isChoosing,
  onDone,
  onLost,
}: {
  lang: Lang;
  photos: PhotoAdminItem[];
  change: Change;
  isChoosing: boolean;
  onDone: () => void;
  /** What is on the screen is no longer what the server has: read it again. */
  onLost: () => void;
}) {
  const en = lang === "en";
  const ask = useAsk();
  const notify = useNotify();
  const list = useRef<HTMLUListElement>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  // Whichever button ended the choosing. What is chosen and no longer shown
  // would otherwise still be there the next time, when "Delete" is pressed.
  if (!isChoosing && chosen.size > 0) setChosen(new Set());

  const order = useReorder({
    list,
    items: photos,
    show: (next) => change(() => next),
    save: (next) => {
      reorderPhotos(next.map((photo) => photo.id))
        .then(() => notify.ok(en ? "The order is saved." : "Редът е записан."))
        .catch(() => {
          notify.bad(en ? "The order was not saved." : "Редът не се записа.");
          onLost();
        });
    },
  });

  /** One picture or forty: the same request, and the same way back. */
  async function publish(ids: string[], isPublished: boolean) {
    // Only these, and not the whole list as it was: others may have arrived or
    // moved by the time the answer comes.
    const before = new Map(photos.filter((p) => ids.includes(p.id)).map((p) => [p.id, p.isPublished]));
    change((all) => all.map((photo) => (ids.includes(photo.id) ? { ...photo, isPublished } : photo)));

    try {
      await publishPhotos(ids, isPublished);
      const many = ids.length > 1;
      notify.ok(
        isPublished
          ? en ? "In the gallery now." : many ? "Вече са в галерията." : "Вече е в галерията."
          : en ? "Hidden from visitors." : many ? "Скрити са от посетителите." : "Скрита е от посетителите.",
      );
    } catch (caught: unknown) {
      change((all) => all.map((p) => ({ ...p, isPublished: before.get(p.id) ?? p.isPublished })));
      notify.bad(inOneLine(caught, lang));
    }
  }

  async function removeChosen() {
    const ids = photos.filter((photo) => chosen.has(photo.id)).map((photo) => photo.id);
    const isSure = await ask({
      title: en
        ? ids.length === 1 ? "Delete this picture?" : `Delete these ${ids.length} pictures?`
        : ids.length === 1 ? "Да изтрия ли снимката?" : `Да изтрия ли тези ${ids.length} снимки?`,
      text: en
        ? "They cannot be brought back. To take them off the site and keep them, hide them instead."
        : "После няма връщане. Ако искаш само да не се виждат на сайта, скрий ги.",
      yes: en ? "Delete" : "Изтрий",
      isDanger: true,
    });
    if (!isSure) return;

    const answers = await Promise.allSettled(ids.map((id) => deletePhoto(id)));
    const gone = ids.filter((_, index) => answers[index]?.status === "fulfilled");
    change((all) => all.filter((photo) => !gone.includes(photo.id)));
    setChosen(new Set());

    if (gone.length === ids.length) notify.ok(en ? "Deleted." : "Изтрито.");
    else notify.bad(en ? "Some of them were not deleted." : "Някои от тях не се изтриха.");
  }

  function toggle(id: string) {
    setChosen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const ids = photos.filter((photo) => chosen.has(photo.id)).map((photo) => photo.id);

  return (
    <>
      <ul ref={list} className={styles.grid}>
        {photos.map((photo, index) => {
          const name = photo.alt.bg === "" ? `${en ? "Picture" : "Снимка"} ${index + 1}` : photo.alt.bg;
          const picture = (
            <img
              src={photo.urls.small}
              alt={name}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              draggable={false}
              style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
            />
          );

          return (
            <li
              key={photo.id}
              className={`${photo.isPublished ? "" : styles.hidden} ${order.heldId === photo.id ? styles.held : ""}`}
            >
              <div className={styles.thumb}>
                {isChoosing ? (
                  <button type="button" aria-pressed={chosen.has(photo.id)} onClick={() => toggle(photo.id)}>
                    {picture}
                    <span className={styles.tick} aria-hidden="true">
                      <Icon name="check" size={16} />
                    </span>
                  </button>
                ) : (
                  <Link to={`/admin/photos/${photo.id}`}>{picture}</Link>
                )}

                {!photo.isPublished && <span className={styles.badge}>{en ? "Hidden" : "Скрита"}</span>}

                {!isChoosing && (
                  <button
                    type="button"
                    className={styles.grip}
                    aria-label={
                      en
                        ? `Move ${name}, ${index + 1} of ${photos.length}. Use the arrow keys.`
                        : `Премести ${name}, ${index + 1} от ${photos.length}. Със стрелките.`
                    }
                    {...order.grip(photo.id)}
                  >
                    <Icon name="grip" />
                  </button>
                )}
              </div>

              {!isChoosing && (
                <div className={styles.tools}>
                  <button
                    type="button"
                    className={a.icon}
                    aria-label={en ? "Move earlier" : "По-напред"}
                    title={en ? "Move earlier" : "По-напред"}
                    disabled={index === 0}
                    onClick={() => order.step(photo.id, -1)}
                  >
                    <Icon name="left" size={18} />
                  </button>
                  <button
                    type="button"
                    className={a.icon}
                    role="switch"
                    aria-checked={photo.isPublished}
                    aria-label={en ? "Shown in the gallery" : "Показва се в галерията"}
                    title={photo.isPublished ? (en ? "Hide" : "Скрий") : en ? "Show" : "Покажи"}
                    onClick={() => void publish([photo.id], !photo.isPublished)}
                  >
                    <Icon name={photo.isPublished ? "eye" : "hidden"} size={19} />
                  </button>
                  <button
                    type="button"
                    className={a.icon}
                    aria-label={en ? "Move later" : "По-назад"}
                    title={en ? "Move later" : "По-назад"}
                    disabled={index === photos.length - 1}
                    onClick={() => order.step(photo.id, 1)}
                  >
                    <Icon name="right" size={18} />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {isChoosing && (
        // The same place as the save bar of a form, and the tab bar steps
        // aside for it in the same way.
        <div className={styles.choice} data-savebar>
          <p role="status">
            {ids.length === 0
              ? en ? "Tap the pictures you want" : "Цъкни снимките, които искаш"
              : en ? `${ids.length} chosen` : ids.length === 1 ? "Избрана е 1" : `Избрани са ${ids.length}`}
          </p>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => setChosen(ids.length === photos.length ? new Set() : new Set(photos.map((p) => p.id)))}
          >
            {ids.length === photos.length ? (en ? "None" : "Нито една") : en ? "All" : "Всички"}
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            disabled={ids.length === 0}
            onClick={() => void publish(ids, true)}
          >
            {en ? "Show" : "Покажи"}
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            disabled={ids.length === 0}
            onClick={() => void publish(ids, false)}
          >
            {en ? "Hide" : "Скрий"}
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-danger"
            disabled={ids.length === 0}
            onClick={() => void removeChosen()}
          >
            {en ? "Delete" : "Изтрий"}
          </button>
          <button type="button" className="btn" onClick={onDone}>
            {en ? "Done" : "Готово"}
          </button>
        </div>
      )}
    </>
  );
}
