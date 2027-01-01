import type { EnquiryItem, Lang } from "../../../api/types";
import { formatDate } from "../../../lib/dates";

/** Mail programs stop reading an address somewhere past two thousand characters,
    and every Bulgarian letter takes six of them. What is quoted is only so that
    the person knows which letter this answers. */
const longestQuote = 220;

/**
 * A letter already begun: who it is to, what it is about, a greeting, and below
 * it what they wrote. It opens in whatever program he writes his mail with.
 *
 * `lang` is the language of the admin, and not necessarily theirs; but he can
 * only answer in a language he reads, and the words are his to change.
 */
export function replyAddress(enquiry: EnquiryItem, lang: Lang): string {
  const en = lang === "en";
  const message = enquiry.message.trim();
  const quote = message.length > longestQuote ? `${message.slice(0, longestQuote).trimEnd()}…` : message;
  const when = formatDate(enquiry.createdUtc, lang);

  const subject = en
    ? `Your enquiry of ${when} — Georgi Peev`
    : `Запитването ви от ${when} — Георги Пеев`;

  const body = [
    en ? `Hello ${enquiry.name},` : `Здравейте, ${enquiry.name},`,
    "",
    "",
    "",
    en ? "Georgi Peev" : "Георги Пеев",
    "",
    en ? `On ${when} you wrote:` : `На ${when} написахте:`,
    ...quote.split("\n").map((line) => `> ${line}`),
  ].join("\r\n");

  return `mailto:${encodeURIComponent(enquiry.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Only what a telephone dials: "+359 88 123 4567" is written with spaces. */
export const callAddress = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
