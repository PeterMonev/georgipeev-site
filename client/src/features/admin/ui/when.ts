import type { Lang } from "../../../api/types";
import { toSofiaLocal } from "../../../lib/sofiaTime";

const locale = (lang: Lang) => (lang === "en" ? "en-GB" : "bg-BG");

/** The day in Sofia, as "2026-12-05": two moments on one evening are equal. */
export function sofiaDay(iso: string): string {
  return toSofiaLocal(iso).slice(0, "2026-12-05".length);
}

/** Calendar days from now, not hours: tomorrow morning is 1, however late it is. */
export function daysUntil(iso: string, now: number): number {
  const day = (when: string) => Date.parse(`${sofiaDay(when)}T00:00Z`);
  return Math.round((day(iso) - day(new Date(now).toISOString())) / 86_400_000);
}

/** "днес", "утре", "след 12 дни", "преди 3 месеца" — in whole days up to two months. */
export function distance(iso: string, now: number, lang: Lang): string {
  const days = daysUntil(iso, now);
  const say = new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" });

  if (Math.abs(days) <= 60) return say.format(days, "day");
  if (Math.abs(days) <= 700) return say.format(Math.round(days / 30.4), "month");
  return say.format(Math.round(days / 365), "year");
}

/** "събота, 12 юни 2027 г." — the weekday is how an evening is remembered. */
export function formatDay(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Sofia",
  }).format(new Date(iso));
}

/** The right form of the word after a number: 1 концерт, 2 концерта. */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
