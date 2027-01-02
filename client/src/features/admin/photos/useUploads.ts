import { useCallback, useEffect, useRef, useState } from "react";
import { uploadPhoto } from "../../../api/adminPhotos";
import { ApiError } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { Lang, PhotoAdminItem } from "../../../api/types";
import { inOneLine } from "../ui/describeFailure";
import { useUnsavedChanges } from "../ui/useAdmin";

/** One file on its way up, or the reason it did not make it. */
export type Upload = {
  key: number;
  file: File;
  progress: number;
  status: "waiting" | "uploading" | "failed";
  message?: string;
};

/** Phones upload over slow links: three at a time keeps every bar moving. */
const parallel = 3;

/** The server's own limit. Asking it would mean sending all of it first. */
const mostBytes = 20 * 1024 * 1024;

export function useUploads(lang: Lang, onUploaded: (photo: PhotoAdminItem) => void) {
  const en = lang === "en";
  const [uploads, setUploads] = useState<Upload[]>([]);
  // Counters live in refs, not state: changing them must not re-render.
  const nextKey = useRef(0);
  const active = useRef(0);
  const queue = useRef<{ key: number; file: File }[]>([]);
  const uploaded = useRef(onUploaded);

  useEffect(() => {
    uploaded.current = onUploaded;
  });

  // Leaving the page is a way of saying "stop", and the question asked before
  // it says so. Nothing may go on arriving in the gallery after that.
  const leaving = useRef<AbortController>(null);
  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller;
    return () => {
      queue.current = [];
      controller.abort();
    };
  }, []);

  const isBusy = uploads.some((upload) => upload.status !== "failed");
  useUnsavedChanges(isBusy, {
    title: en ? "The pictures are still going up" : "Снимките още се качват",
    text: en ? "Those that have not arrived will stop." : "Тези, които още не са пристигнали, ще спрат.",
  });

  const patch = useCallback((key: number, changes: Partial<Upload>) => {
    setUploads((current) => current.map((u) => (u.key === key ? { ...u, ...changes } : u)));
  }, []);

  const pump = useCallback(() => {
    async function send({ key, file }: { key: number; file: File }) {
      patch(key, { status: "uploading" });

      try {
        if (file.size > mostBytes) throw new ApiError(400, "Too large", { file: ["TooLarge"] });
        const photo = await uploadPhoto(
          file,
          (fraction) => patch(key, { progress: fraction }),
          leaving.current?.signal,
        );
        // Done: the photo joins the grid and the bar has nothing left to say.
        setUploads((current) => current.filter((u) => u.key !== key));
        uploaded.current(photo);
      } catch (caught: unknown) {
        patch(key, { status: "failed", message: describe(caught, lang) });
      }

      active.current -= 1;
      next();
    }

    function next() {
      while (active.current < parallel && queue.current.length > 0) {
        active.current += 1;
        void send(queue.current.shift()!);
      }
    }

    next();
  }, [lang, patch]);

  const add = useCallback(
    (files: Iterable<File>) => {
      const added = [...files].map((file) => ({ key: nextKey.current++, file }));
      setUploads((current) => [
        ...current,
        ...added.map(({ key, file }) => ({ key, file, progress: 0, status: "waiting" as const })),
      ]);
      queue.current.push(...added);
      pump();
    },
    [pump],
  );

  const dismiss = useCallback((key: number) => {
    setUploads((current) => current.filter((u) => u.key !== key));
  }, []);

  const retry = useCallback(
    (upload: Upload) => {
      dismiss(upload.key);
      add([upload.file]);
    },
    [add, dismiss],
  );

  return { uploads, add, dismiss, retry };
}

function describe(caught: unknown, lang: Lang): string {
  if (caught instanceof ApiError && caught.status === 400) {
    return Object.values(translateErrors(caught.errors, lang)).flat().join(" ");
  }

  if (caught instanceof ApiError && caught.status === 401) return inOneLine(caught, lang);

  return lang === "en" ? "It did not get through." : "Не успя да стигне.";
}
