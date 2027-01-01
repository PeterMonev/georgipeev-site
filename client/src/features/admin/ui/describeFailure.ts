import { ApiError, type FieldErrors } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { Lang } from "../../../api/types";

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
