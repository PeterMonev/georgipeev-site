import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router";
import type { FieldErrors } from "../../api/client";
import { sendEnquiry } from "../../api/enquiries";
import type { Lang } from "../../api/types";
import { toSofiaLocal } from "../../lib/sofiaTime";
import { check, describeFailure, LEAST, MOST, occasions, toInput, type Values } from "./enquiry";
import styles from "./EnquiryForm.module.css";
import { Field, Question } from "./Question";

/**
 * The booking, asked as a person would ask it: four questions, one under
 * another, all on the page from the start. Nothing is hidden behind "next" --
 * somebody deciding whether to write wants to see how much it is.
 */
export function EnquiryForm({
  lang,
  values,
  onChange,
  onSent,
}: {
  lang: Lang;
  values: Values;
  onChange: (values: Values) => void;
  onSent: () => void;
}) {
  const en = lang === "en";
  const form = useRef<HTMLFormElement>(null);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  // The calendar begins today; check() sees to what is typed by hand. Read
  // once, like every clock here.
  const [today] = useState(() => toSofiaLocal(new Date().toISOString()).slice(0, 10));

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    onChange({ ...values, [key]: value });
    // The complaint goes as soon as it is being dealt with, and is made again
    // on the next attempt if it still holds.
    if (errors[key] !== undefined) setErrors({ ...errors, [key]: undefined });
  }

  function complain(found: FieldErrors) {
    // Drawn at once and not in React's own time: the first field with an error
    // is about to be looked for, and has to carry the mark by then.
    flushSync(() => setErrors(found));
    form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const wrong = check(values, lang);
    if (Object.keys(wrong).length > 0) return complain(wrong);

    setSending(true);
    setErrors({});
    try {
      await sendEnquiry(toInput(values, lang));
      onSent();
    } catch (caught: unknown) {
      complain(describeFailure(caught, lang));
      setSending(false);
    }
  }

  const written = values.message.trim().length;

  return (
    // noValidate: the browser's own bubbles name one mistake at a time, in the
    // browser's language, and disappear. Ours stay beside their fields.
    <form ref={form} onSubmit={(event) => void handleSubmit(event)} className={styles.form} noValidate>
      <Question number={1} ask={en ? "What is your name?" : "Как се казвате?"}>
        <Field label={en ? "Name" : "Име"} problem={errors.name}>
          {(field) => (
            <input
              {...field}
              value={values.name}
              onChange={(event) => set("name", event.target.value)}
              maxLength={120}
              autoComplete="name"
              required
            />
          )}
        </Field>
      </Question>

      <Question number={2} ask={en ? "What is the occasion?" : "Какъв е поводът?"}>
        <div className={styles.occasions}>
          {[...occasions[lang], en ? "Something else" : "Друго"].map((occasion, index, all) => {
            // The last one says only that none of the others fits; that is
            // the same as saying nothing, and is sent as nothing.
            const value = index === all.length - 1 ? null : index;

            return (
              <label key={occasion} className={styles.occasion}>
                <input
                  type="radio"
                  name="occasion"
                  checked={values.occasion === value}
                  onChange={() => set("occasion", value)}
                />
                <span>{occasion}</span>
              </label>
            );
          })}
        </div>

        <Field
          label={en ? "Tell it in your own words" : "Разкажете с ваши думи"}
          problem={errors.message}
          hint={
            written < LEAST
              ? en
                ? `At least ${LEAST} characters, so the answer can be useful.`
                : `Поне ${LEAST} знака, за да е полезен отговорът.`
              : `${written} / ${MOST}`
          }
        >
          {(field) => (
            <textarea
              {...field}
              rows={4}
              value={values.message}
              onChange={(event) => set("message", event.target.value)}
              placeholder={en ? "Where, how many people, what you imagine…" : "Къде, колко души, какво си представяте…"}
              maxLength={MOST}
              required
            />
          )}
        </Field>
      </Question>

      <Question number={3} ask={en ? "When?" : "Кога?"}>
        <div className={styles.narrow}>
          <Field label={en ? "Date, if you have one" : "Дата, ако вече има"} problem={errors.eventDate}>
            {(field) => (
              <input
                {...field}
                type="date"
                min={today}
                value={values.eventDate}
                onChange={(event) => set("eventDate", event.target.value)}
              />
            )}
          </Field>
        </div>
      </Question>

      <Question number={4} ask={en ? "Where should the answer go?" : "Къде да дойде отговорът?"}>
        <div className={styles.halves}>
          <Field label={en ? "Email" : "Имейл"} problem={errors.email}>
            {(field) => (
              <input
                {...field}
                type="email"
                inputMode="email"
                value={values.email}
                onChange={(event) => set("email", event.target.value)}
                maxLength={200}
                autoComplete="email"
                required
              />
            )}
          </Field>

          <Field label={en ? "Telephone, if you like" : "Телефон, ако искате"} problem={errors.phone}>
            {(field) => (
              <input
                {...field}
                type="tel"
                value={values.phone}
                onChange={(event) => set("phone", event.target.value)}
                maxLength={40}
                autoComplete="tel"
              />
            )}
          </Field>
        </div>
      </Question>

      {/*
        The honeypot. Hidden from sight and from screen readers, and left out
        of the tab order, so nobody filling this form in can reach it — which
        is what makes a filled-in one proof of a script.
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

      <div className={styles.send}>
        {errors.form !== undefined && (
          <p role="alert" className={styles.failed}>
            {errors.form.join(" ")}
          </p>
        )}

        {/* Not disabled while sending: a disabled button drops the focus, and
            the keyboard is left standing nowhere. A second press does nothing. */}
        <button type="submit" className={`btn ${styles.button}`} aria-disabled={sending || undefined}>
          {sending ? (en ? "Sending…" : "Изпраща се…") : en ? "Send the enquiry" : "Изпрати запитването"}
        </button>

        <p className={styles.privacy}>
          {en
            ? "What you write is used only to answer you, and is deleted after a year. "
            : "Написаното се ползва само за да получите отговор и се изтрива след година. "}
          <Link to="/privacy">{en ? "More about it" : "Повече за личните данни"}</Link>
        </p>
      </div>
    </form>
  );
}
