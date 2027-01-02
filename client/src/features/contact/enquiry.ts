import { ApiError, type FieldErrors } from "../../api/client";
import { translateErrors } from "../../api/errorMessages";
import type { EnquiryInput, Lang } from "../../api/types";
import { fromSofiaLocal, toSofiaLocal } from "../../lib/sofiaTime";

export type Values = {
  name: string;
  email: string;
  phone: string;
  /** "2027-05-09", or empty: most people ask before the date is settled. */
  eventDate: string;
  /**
   * Which of the occasions below, or null for none of them. The place in the
   * list and not the words, so that it is the same one in either language.
   */
  occasion: number | null;
  message: string;
  /** The honeypot. A person never sees this field, so it stays empty. */
  website: string;
};

export const empty: Values = {
  name: "",
  email: "",
  phone: "",
  eventDate: "",
  occasion: null,
  message: "",
  website: "",
};

export const occasions: Record<Lang, string[]> = {
  bg: ["Сватба", "Градски празник", "Фирмена вечер"],
  en: ["A wedding", "A town festival", "A company evening"],
};

/** The shortest message the server will take; shown as a count while typing. */
export const LEAST = 20;

/** The longest one typed here. The server takes 2000, the occasion included. */
export const MOST = 1950;

/** The chosen occasion in words. It goes ahead of the message. */
export const occasionOf = (values: Values, lang: Lang) =>
  values.occasion === null ? "" : occasions[lang][values.occasion];

/** What the server is sent: trimmed, and with nothing where nothing was said. */
export function toInput(values: Values, lang: Lang): EnquiryInput {
  const message = values.message.trim();
  const occasion = occasionOf(values, lang);

  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() === "" ? null : values.phone.trim(),
    // A date is a day in Sofia, turned into the instant it begins.
    eventDate: values.eventDate === "" ? null : fromSofiaLocal(`${values.eventDate}T00:00`),
    message: occasion === "" ? message : `${occasion}.\n${message}`,
    website: values.website === "" ? null : values.website,
  };
}

/**
 * What can be seen to be missing without asking the server.
 *
 * In the server's own codes, turned into words by the same table: whichever
 * of the two notices first, the person reads the same sentence. The server
 * still checks everything; this only saves a round trip.
 */
export function check(values: Values, lang: Lang, now = new Date()): FieldErrors {
  const wrong: Record<string, string[]> = {};
  const email = values.email.trim();
  const message = values.message.trim();

  if (values.name.trim() === "") wrong.name = ["Required"];

  if (email === "") wrong.email = ["Required"];
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) wrong.email = ["InvalidEmail"];

  if (message === "") wrong.message = ["Required"];
  else if (message.length < LEAST) wrong.message = ["TooShort"];

  // The field has a "min", and a keyboard types straight past it.
  if (values.eventDate !== "") {
    const starts = fromSofiaLocal(`${values.eventDate}T00:00`);
    const today = fromSofiaLocal(`${toSofiaLocal(now.toISOString()).slice(0, 10)}T00:00`);
    if (starts === null) wrong.eventDate = ["InvalidDate"];
    else if (today !== null && starts < today) wrong.eventDate = ["Past"];
  }

  return translateErrors(wrong, lang);
}

/** Turns whatever went wrong on the way into something that can be read. */
export function describeFailure(caught: unknown, lang: Lang): FieldErrors {
  const en = lang === "en";

  if (caught instanceof ApiError) {
    switch (caught.status) {
      case 400:
        return translateErrors(caught.errors, lang);

      // The rate limit. Not a mistake to correct — only too many in a row.
      case 429:
        return {
          form: [
            en
              ? "Too many enquiries from here just now. Try again in a few minutes."
              : "Твърде много запитвания оттук в момента. Опитайте пак след няколко минути.",
          ],
        };
    }
  }

  return {
    form: [en ? "The enquiry did not get through. Try again." : "Запитването не мина. Опитайте пак."],
  };
}
