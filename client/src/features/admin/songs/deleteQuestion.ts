import type { Lang } from "../../../api/types";
import type { Question } from "../ui/adminContext";

export function deleteQuestion(title: string, lang: Lang): Question {
  return lang === "en"
    ? {
        title: "Delete this song?",
        text: `“${title}” leaves the site. The video on YouTube stays where it is.`,
        yes: "Delete",
        isDanger: true,
      }
    : {
        title: "Да изтрия ли песента?",
        text: `„${title}“ изчезва от сайта. Видеото в YouTube си остава.`,
        yes: "Изтрий",
        isDanger: true,
      };
}
