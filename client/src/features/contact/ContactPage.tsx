import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ApiError, type FieldErrors } from "../../api/client";
import { sendEnquiry } from "../../api/enquiries";
import { translateErrors } from "../../api/errorMessages";
import type { EnquiryInput, Lang } from "../../api/types";
import { FieldError } from "../../components/FieldError";
import { fromSofiaLocal } from "../../lib/sofiaTime";
import { usePageTitle } from "../../lib/usePageTitle";
import f from "../../styles/form.module.css";
import styles from "./Contact.module.css";

type Values = {
  name: string;
  email: string;
  phone: string;
  /** "2027-05-09", or empty: most people ask before the date is settled. */
  eventDate: string;
  message: string;
  /** The honeypot. A person never sees this field, so it stays empty. */
  website: string;
};

type Outcome =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent" }
  | { status: "failed"; errors: FieldErrors };

const empty: Values = {
  name: "",
  email: "",
  phone: "",
  eventDate: "",
  message: "",
  website: "",
};

/** The shortest message the server will take; shown as a count while typing. */
const LEAST = 20;

export function ContactPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const [values, setValues] = useState<Values>(empty);
  const [outcome, setOutcome] = useState<Outcome>({ status: "idle" });

  usePageTitle(en ? "Booking" : "Запитване", lang);

  const errors: FieldErrors = outcome.status === "failed" ? outcome.errors : {};

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ status: "sending" });

    const input: EnquiryInput = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() === "" ? null : values.phone.trim(),
      // A date is a day in Sofia, turned into the instant it begins.
      eventDate:
        values.eventDate === "" ? null : fromSofiaLocal(`${values.eventDate}T00:00`),
      message: values.message.trim(),
      website: values.website === "" ? null : values.website,
    };

    try {
      await sendEnquiry(input);
      setOutcome({ status: "sent" });
      setValues(empty);
    } catch (caught: unknown) {
      setOutcome({ status: "failed", errors: describeFailure(caught, lang) });
    }
  }

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <p className="kicker">{en ? "Booking" : "Запитване"}</p>
        <h1>{en ? "Ask about a date" : "Питайте за дата"}</h1>
        <p className={styles.lede}>
          {en
            ? "A wedding, a town festival, a company evening — write what you have in mind and Georgi will answer from his own address."
            : "Сватба, градски празник, фирмена вечер — напишете какво имате предвид и Георги ще отговори от своя имейл."}
        </p>
      </div>

      {outcome.status === "sent" ? (
        <p role="status" className={styles.thanks}>
          {en
            ? "Thank you — the enquiry has arrived. An answer comes by email."
            : "Благодаря — запитването пристигна. Отговорът идва по имейл."}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className={f.form} noValidate={false}>
          <label className={f.field}>
            <span>{en ? "Name" : "Име"}</span>
            <input
              value={values.name}
              onChange={(event) => set("name", event.target.value)}
              maxLength={120}
              autoComplete="name"
              required
            />
          </label>
          <FieldError messages={errors.name} />

          <div className={f.halves}>
            <label className={f.field}>
              <span>{en ? "Email" : "Имейл"}</span>
              <input
                type="email"
                value={values.email}
                onChange={(event) => set("email", event.target.value)}
                maxLength={200}
                autoComplete="email"
                required
              />
            </label>

            <label className={f.field}>
              <span>{en ? "Telephone" : "Телефон"}</span>
              <input
                type="tel"
                value={values.phone}
                onChange={(event) => set("phone", event.target.value)}
                maxLength={40}
                autoComplete="tel"
              />
            </label>
          </div>
          <FieldError messages={errors.email} />
          <FieldError messages={errors.phone} />

          <label className={f.field}>
            <span>{en ? "Date, if you have one" : "Дата, ако има"}</span>
            <input
              type="date"
              value={values.eventDate}
              onChange={(event) => set("eventDate", event.target.value)}
            />
          </label>
          <FieldError messages={errors.eventDate} />

          <label className={f.field}>
            <span>{en ? "What is the occasion?" : "Какъв е поводът?"}</span>
            <textarea
              rows={7}
              value={values.message}
              onChange={(event) => set("message", event.target.value)}
              maxLength={2000}
              minLength={LEAST}
              required
            />
          </label>
          <small className={f.hint}>
            {values.message.trim().length < LEAST
              ? en
                ? `At least ${LEAST} characters, so the answer can be useful.`
                : `Поне ${LEAST} знака, за да е полезен отговорът.`
              : `${values.message.trim().length} / 2000`}
          </small>
          <FieldError messages={errors.message} />

          {/*
            The honeypot. Hidden from sight and from screen readers, and left
            out of the tab order, so nobody filling this form in can reach it —
            which is what makes a filled-in one proof of a script.
          */}
          <div className={styles.trap} aria-hidden="true">
            <label>
              Website
              <input
                type="text"
                value={values.website}
                onChange={(event) => set("website", event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </div>

          <FieldError messages={errors.form} />

          <div className={f.actions}>
            <button type="submit" className="btn" disabled={outcome.status === "sending"}>
              {outcome.status === "sending"
                ? en ? "Sending…" : "Изпраща се…"
                : en ? "Send" : "Изпрати"}
            </button>
          </div>

          <p className={styles.privacy}>
            {en
              ? "What you write is used only to answer you, and is deleted after a year. "
              : "Написаното се ползва само за да получите отговор и се изтрива след година. "}
            <Link to="/privacy">{en ? "More about it" : "Повече за личните данни"}</Link>
          </p>
        </form>
      )}
    </section>
  );
}

function describeFailure(caught: unknown, lang: Lang): FieldErrors {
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
    form: [
      en
        ? "The enquiry did not get through. Try again."
        : "Запитването не мина. Опитайте пак.",
    ],
  };
}
