import { useCallback } from "react";
import { ApiError } from "../../../api/client";
import type { Lang } from "../../../api/types";
import type { Question } from "./adminContext";
import { useAsk, useNotify } from "./useAdmin";

/** Asks, deletes, and says how it went. True when the thing is gone. */
export function useRemove(lang: Lang) {
  const en = lang === "en";
  const ask = useAsk();
  const notify = useNotify();

  return useCallback(
    async (question: Question, remove: () => Promise<void>): Promise<boolean> => {
      if (!(await ask(question))) return false;

      try {
        await remove();
      } catch (caught: unknown) {
        // Already gone is what was asked for.
        if (!(caught instanceof ApiError && caught.status === 404)) {
          notify.bad(en ? "It was not deleted. Try again." : "Не се изтри. Опитай пак.");
          return false;
        }
      }

      notify.ok(en ? "Deleted." : "Изтрито.");
      return true;
    },
    [ask, notify, en],
  );
}
