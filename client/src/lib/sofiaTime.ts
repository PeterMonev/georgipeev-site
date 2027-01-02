/**
 * The site lives in one time zone, Europe/Sofia, whatever zone the browser
 * happens to be in. A concert typed as "19:30" is 19:30 in Sofia even when
 * Georgi enters it from a hotel in London. These two functions move between
 * that wall-clock text and the UTC instant the server stores.
 */

const zone = "Europe/Sofia";

/** "2026-12-05T17:30:00+00:00" → "2026-12-05T19:30", what <input type="datetime-local"> wants. */
export function toSofiaLocal(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/**
 * "2026-12-05T19:30" read as Sofia time → "2026-12-05T17:30:00.000Z".
 *
 * null for what is not a date yet. A date field gives its value while the year
 * is still being typed, so on the way to 2027 it says 0002, 0020 and 0202, and
 * with one digit too many 20277.
 */
export function fromSofiaLocal(local: string): string | null {
  const [year, month, day, hour, minute] = local.split(/[-T:]/).map(Number);
  if (!(year >= 1900 && year <= 2100) || [month, day, hour, minute].some(Number.isNaN)) return null;

  // Pretend the wall clock is UTC, ask what Sofia shows at that instant, and
  // the difference is Sofia's offset at that time of year — DST included.
  const typed = Date.UTC(year, month - 1, day, hour, minute);
  const guess = typed - offsetAt(typed);

  // The first guess looked two or three hours too late, and on the night the
  // clocks change that can be the other side of the change. Asking again from
  // the guess itself settles it.
  return new Date(typed - offsetAt(guess)).toISOString();
}

/** How far ahead of UTC Sofia is at an instant, in milliseconds. */
function offsetAt(instant: number): number {
  return Date.parse(`${toSofiaLocal(new Date(instant).toISOString())}:00Z`) - instant;
}
