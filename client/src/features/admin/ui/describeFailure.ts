import { ApiError, type FieldErrors } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { Lang } from "../../../api/types";

/**
 * Why a press on a list did not work, in one sentence. There is nothing to
 * lose there, so somebody who has been signed out is simply told how to go on:
 * "try again" would be advice that can never work.
 */
export function inOneLine(caught: unknown, lang: Lang): string {
  const en = lang === "en";

  if (caught instanceof ApiError && caught.status === 401) {
    return en
      ? "You have been signed out. Reload the page to sign in again."
      : "Входът ти е изтекъл. Презареди страницата и влез отново.";
  }

  return en ? "That did not work. Try again." : "Не се получи. Опитай пак.";
}

/**
 * Every way a save can fail, as messages under the fields they belong to. What
 * belongs to no field goes under "form", and is shown beside the save button.
 */
export function describeFailure(caught: unknown, lang: Lang): FieldErrors {
  const en = lang === "en";

  if (caught instanceof ApiError) {
    switch (caught.status) {
      case 400:
        return translateErrors(caught.errors, lang);

      case 401:
        // Not sent to the sign-in page: what has been written would be lost.
        return {
          form: [
            en
              ? "You have been signed out. Sign in in a new tab, then save here again — nothing is lost."
              : "Входът ти е изтекъл. Влез отново в нов раздел и запази пак оттук — нищо не е изгубено.",
          ],
        };

      case 404:
        return {
          form: [
            en
              ? "This has been deleted in the meantime, so there is nowhere to save it."
              : "Междувременно това е изтрито и няма къде да се запише.",
          ],
        };

      case 409:
        return {
          form: [
            en
              ? "It was changed somewhere else while you were writing. Copy what you need, reload the page and add it again."
              : "Това е променено от друго място, докато пишеше. Копирай си каквото ти трябва, презареди страницата и го добави пак.",
          ],
        };
    }
  }

  return {
    form: [
      en
        ? "It was not saved. Check the connection and try again."
        : "Не се записа. Провери връзката и опитай пак.",
    ],
  };
}
