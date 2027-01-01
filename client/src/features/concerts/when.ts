import type { ConcertListItem, Lang } from "../../api/types";
import { toSofiaLocal } from "../../lib/sofiaTime";

const zone = "Europe/Sofia";

/** A moment taken apart into the pieces a poster sets in different sizes. */
export type When = {
  day: string;
  month: string;
  year: string;
  weekday: string;
  time: string;
};

export function whenOf(iso: string, lang: Lang): When {
  const date = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "bg-BG", { ...options, timeZone: zone }).format(date);

  return {
    day: part({ day: "numeric" }),
    month: part({ month: "long" }),
    // Not part({ year }): Bulgarian adds "г." to it, which is right in a
    // sentence and a smudge under a large numeral.
    year: toSofiaLocal(iso).slice(0, 4),
    weekday: part({ weekday: "long" }),
    time: part({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
}

/**
 * How many nights are left, counted on the calendar in Sofia.
 *
 * Not the hours divided by 24: at ten in the evening a concert at eight the
 * next day is "tomorrow", although it is less than a day away.
 */
export function daysUntil(iso: string, now: number): number {
  const midnight = (instant: string) => Date.parse(`${toSofiaLocal(instant).slice(0, 10)}T00:00Z`);

  return Math.round((midnight(iso) - midnight(new Date(now).toISOString())) / 86_400_000);
}

/** The same count as two lines for the label of the record, and as a sentence. */
export function countdown(iso: string, now: number, lang: Lang): { large: string; small: string; said: string } {
  const en = lang === "en";
  const days = daysUntil(iso, now);
  const { time } = whenOf(iso, lang);

  if (days <= 0) return { large: en ? "Today" : "Днес", small: time, said: en ? "Today" : "Днес" };
  if (days === 1) return { large: en ? "Tomorrow" : "Утре", small: time, said: en ? "Tomorrow" : "Утре" };

  return {
    large: String(days),
    small: en ? "days" : "дни",
    said: en ? `In ${days} days` : `След ${days} дни`,
  };
}

/** Concerts under the month they are in. They arrive sorted, and stay so. */
export function byMonth(concerts: ConcertListItem[]): { key: string; concerts: ConcertListItem[] }[] {
  const months: { key: string; concerts: ConcertListItem[] }[] = [];

  for (const concert of concerts) {
    const key = toSofiaLocal(concert.startsAt).slice(0, 7);
    const last = months.at(-1);

    if (last?.key === key) last.concerts.push(concert);
    else months.push({ key, concerts: [concert] });
  }

  return months;
}
