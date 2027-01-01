import type { Lang } from "../../../api/types";
import type { Question } from "../ui/adminContext";

export function deleteQuestion(title: string, lang: Lang): Question {
  return lang === "en"
    ? {
        title: "Delete this story?",
        text: `“${title}” cannot be brought back. To take it off the site and keep it, switch it to a draft instead.`,
        yes: "Delete",
        isDanger: true,
      }
    : {
        title: "Да изтрия ли новината?",
        text: `„${title}“ няма да може да се върне. Ако искаш само да не се вижда на сайта, направи я чернова.`,
        yes: "Изтрий",
        isDanger: true,
      };
}
