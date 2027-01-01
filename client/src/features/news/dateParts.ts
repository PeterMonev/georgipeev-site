import type { Lang } from "../../api/types";

/**
 * The pieces of a date that the front page sets in different sizes: the day as
 * a numeral to be seen from across the room, the month and the year small
 * beside it. Sofia time, like every other date on the site.
 */
export function dateParts(iso: string, lang: Lang) {
  const date = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "bg-BG", { ...options, timeZone: "Europe/Sofia" }).formatToParts(date);
  // Taken out of the parts because Bulgarian writes "2026 г." when asked for a
  // year alone, and a heading wants the number.
  const only = (type: "day" | "month" | "year") =>
    part({ day: "numeric", month: "long", year: "numeric" }).find((piece) => piece.type === type)?.value ?? "";

  return { day: only("day"), month: only("month"), year: only("year") };
}
