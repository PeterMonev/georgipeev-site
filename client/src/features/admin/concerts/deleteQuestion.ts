import type { Lang } from "../../../api/types";
import type { Question } from "../ui/adminContext";

/** Names the concert, so the wrong row is noticed before it is gone. */
export function deleteQuestion(venue: string, city: string, lang: Lang): Question {
  return lang === "en"
    ? {
        title: "Delete this concert?",
        text: `${venue}, ${city}. It cannot be brought back. To take it off the site and keep it, switch it to a draft instead.`,
        yes: "Delete",
        isDanger: true,
      }
    : {
        title: "Да изтрия ли концерта?",
        text: `${venue}, ${city}. После няма връщане. Ако искаш само да не се вижда на сайта, направи го чернова.`,
        yes: "Изтрий",
        isDanger: true,
      };
}
