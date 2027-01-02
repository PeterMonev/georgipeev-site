import { useEffect, useRef, useState } from "react";
import type { Lang } from "../../../api/types";
import a from "../../../styles/admin.module.css";
import { Icon } from "../ui/Icon";
import styles from "./Uploads.module.css";
import type { Upload } from "./useUploads";

/**
 * Where pictures come in: a button, and the whole window while files are being
 * dragged over it — nobody should have to aim.
 */
export function UploadZone({ lang, isFirst, onFiles }: { lang: Lang; isFirst: boolean; onFiles: (files: File[]) => void }) {
  const en = lang === "en";
  const input = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    // Moving over a child leaves the parent, so the two events are counted:
    // the files are gone only when as many have left as have entered.
    let depth = 0;
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

    function enter(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth += 1;
      setIsOver(true);
    }

    function leave(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth -= 1;
      if (depth <= 0) {
        depth = 0;
        setIsOver(false);
      }
    }

    function over(event: DragEvent) {
      // Without this the browser opens the file as a page — and the site is gone.
      if (hasFiles(event)) event.preventDefault();
    }

    function drop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setIsOver(false);
      onFiles([...(event.dataTransfer?.files ?? [])]);
    }

    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);

    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [onFiles]);

  return (
    <>
      <button
        type="button"
        className={`${styles.zone} ${isFirst ? styles.first : ""}`}
        onClick={() => input.current?.click()}
      >
        <Icon name="upload" size={isFirst ? 34 : 24} />
        <span>
          <strong>
            {isFirst
              ? en ? "Add the first pictures" : "Качи първите снимки"
              : en ? "Add pictures" : "Качи снимки"}
          </strong>
          <small>
            {en
              ? "Choose them, or drop them anywhere on this page. They go straight into the gallery."
              : "Избери ги или ги пусни където и да е тук. Отиват направо в галерията."}
          </small>
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          // The same file twice in a row would otherwise not be a change.
          event.target.value = "";
        }}
      />

      {isOver && (
        <div className={styles.over} aria-hidden="true">
          <Icon name="upload" size={44} />
          <strong>{en ? "Let go and they are on their way" : "Пусни ги и тръгват"}</strong>
        </div>
      )}
    </>
  );
}

export function UploadList({
  lang,
  uploads,
  onRetry,
  onDismiss,
}: {
  lang: Lang;
  uploads: Upload[];
  onRetry: (upload: Upload) => void;
  onDismiss: (key: number) => void;
}) {
  const en = lang === "en";
  if (uploads.length === 0) return null;

  return (
    <ul className={styles.uploads} aria-label={en ? "On their way" : "Качват се"}>
      {uploads.map((upload) => (
        <li key={upload.key}>
          <span className={styles.name}>{upload.file.name}</span>

          {upload.status === "failed" ? (
            <>
              <span className={styles.problem} role="alert">
                {upload.message}
              </span>
              <span className={styles.buttons}>
                <button type="button" className="btn btn-quiet" onClick={() => onRetry(upload)}>
                  {en ? "Again" : "Пак"}
                </button>
                <button
                  type="button"
                  className={a.icon}
                  onClick={() => onDismiss(upload.key)}
                  aria-label={en ? "Dismiss" : "Затвори"}
                >
                  <Icon name="close" size={16} />
                </button>
              </span>
            </>
          ) : (
            <>
              <progress max={1} value={upload.progress} aria-label={upload.file.name} />
              <small>
                {upload.status === "waiting"
                  ? en ? "waiting" : "чака ред"
                  : upload.progress < 1
                    ? `${Math.round(upload.progress * 100)}%`
                    : // All of it is there; the server makes the three sizes.
                      en ? "getting ready" : "подготвя се"}
              </small>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
