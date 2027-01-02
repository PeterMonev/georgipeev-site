import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { createConcert, updateConcert } from "../../../api/adminConcerts";
import type { FieldErrors } from "../../../api/client";
import type { ConcertAdminDetail, ConcertInput, Lang, Localized } from "../../../api/types";
import { suggestSlug } from "../../../lib/slugify";
import { fromSofiaLocal, toSofiaLocal } from "../../../lib/sofiaTime";
import f from "../../../styles/adminForm.module.css";
import { Section, TextField } from "../ui/Field";
import { LocalizedField } from "../ui/LocalizedField";
import { SaveBar } from "../ui/SaveBar";
import { Switch } from "../ui/Switch";
import { cleanUrl, isSlug, isUrl } from "../ui/url";
import { useEditor } from "../ui/useEditor";
import { distance, formatDay } from "../ui/when";
import { ConcertPreview } from "./ConcertPreview";
import { PastPlaces } from "./PastPlaces";

/**
 * What the inputs hold — text everywhere, because inputs speak text. The
 * typed ConcertInput is built from this once, at submit.
 */
export type ConcertValues = {
  /** null until edited: the address is then derived from the date and city. */
  slug: string | null;
  /** "2026-12-05" and "19:30", Sofia wall clock. */
  date: string;
  time: string;
  venue: Localized;
  city: Localized;
  note: Localized;
  description: Localized;
  ticketUrl: string;
  isPublished: boolean;
};

const empty: Localized = { bg: "", en: "" };

/** When concerts start. One press instead of a wheel of hours and minutes. */
const usualHours = ["18:00", "19:00", "19:30", "20:00", "20:30", "21:00"];

function initialValues(concert?: ConcertAdminDetail, like?: ConcertAdminDetail): ConcertValues {
  const source = concert ?? like;

  if (source === undefined) {
    return {
      slug: null,
      date: "",
      time: "",
      venue: empty,
      city: empty,
      note: empty,
      description: empty,
      ticketUrl: "",
      isPublished: false,
    };
  }

  const [date, time] = toSofiaLocal(source.startsAt).split("T");

  return {
    venue: source.venue,
    city: source.city,
    note: source.note,
    description: source.description,
    time,
    // The same evening somewhere else has its own day, its own address and its
    // own tickets, and nobody sees it until it has them.
    ...(concert === undefined
      ? { slug: null, date: "", ticketUrl: "", isPublished: false }
      : { slug: concert.slug, date, ticketUrl: concert.ticketUrl ?? "", isPublished: concert.isPublished }),
  };
}

const trim = (text: Localized): Localized => ({ bg: text.bg.trim(), en: text.en.trim() });

/**
 * One form for both jobs: no `concert` means create, a concert means edit.
 * `like` is one to start from, for the same evening on another date.
 */
export function ConcertForm({
  lang,
  concert,
  like,
  onSaved,
}: {
  lang: Lang;
  concert?: ConcertAdminDetail;
  like?: ConcertAdminDetail;
  /** Told what is now stored, for what stands around the form. */
  onSaved?: (concert: ConcertAdminDetail) => void;
}) {
  const en = lang === "en";
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const [version, setVersion] = useState(concert?.version ?? 0);
  const [now] = useState(() => Date.now());

  const editor = useEditor(() => initialValues(concert, like), lang, form);
  const { values, set, errors } = editor;

  // Derived, not stored: while the address has not been touched it follows
  // the date and the city. The moment it is edited, values.slug takes over.
  const slug = values.slug ?? suggestSlug(values.date, values.city.bg);
  const startsAt =
    values.date !== "" && values.time !== "" ? fromSofiaLocal(`${values.date}T${values.time}`) : null;
  const isOver = startsAt !== null && Date.parse(startsAt) < now;

  function check(): FieldErrors {
    const problems: FieldErrors = {};
    if (startsAt === null) problems.startsAt = [values.date !== "" && values.time !== "" ? "InvalidDate" : "Required"];
    if (values.city.bg.trim() === "") problems.city = ["BgRequired"];
    if (values.venue.bg.trim() === "") problems.venue = ["BgRequired"];
    if (!isUrl(cleanUrl(values.ticketUrl))) problems.ticketUrl = ["InvalidUrl"];
    // Without a date and a town there is no address yet, and no fault in it.
    if (Object.keys(problems).length === 0 && !isSlug(slug)) problems.slug = ["InvalidSlug"];
    return problems;
  }

  async function save(): Promise<ConcertValues | undefined> {
    const input: ConcertInput = {
      slug,
      startsAt: startsAt ?? "",
      venue: trim(values.venue),
      city: trim(values.city),
      note: trim(values.note),
      description: trim(values.description),
      ticketUrl: cleanUrl(values.ticketUrl),
      isPublished: values.isPublished,
      version,
    };

    if (concert === undefined) {
      await createConcert(input);
      await navigate("/admin/concerts");
      return undefined;
    }

    // The server answers with the new row version. Keeping it means a second
    // save from the same form does not look like a conflict.
    const saved = await updateConcert(concert.id, input);
    setVersion(saved.version);
    onSaved?.(saved);
    return initialValues(saved);
  }

  return (
    <form ref={form} onSubmit={(event) => void editor.submit(event, check, save)} className={f.editor} noValidate>
      <div className={f.main}>
        <Section title={en ? "When" : "Кога"}>
          <div className={f.row}>
            <TextField
              label={en ? "Date" : "Дата"}
              type="date"
              value={values.date}
              onChange={(date) => set("date", date, "startsAt")}
              messages={errors.startsAt}
            />
            <div>
              <TextField
                label={en ? "Start, Sofia time" : "Начало, българско време"}
                type="time"
                value={values.time}
                onChange={(time) => set("time", time, "startsAt")}
              />
              <div className={f.chips} role="group" aria-label={en ? "Usual hours" : "Обичайни часове"}>
                {usualHours.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    aria-pressed={values.time === hour}
                    onClick={() => set("time", hour, "startsAt")}
                  >
                    {hour}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {startsAt !== null && (
            <p className={f.echo} data-tone={isOver ? "bad" : undefined} role="status">
              <strong>{formatDay(startsAt, lang)}</strong>, {values.time} — {distance(startsAt, now, lang)}
              {isOver &&
                (en
                  ? ". This date has passed, so visitors will not see it among the upcoming ones."
                  : ". Тази дата е минала и няма да се вижда при предстоящите.")}
            </p>
          )}
        </Section>

        <Section title={en ? "Where" : "Къде"}>
          {concert === undefined && like === undefined && (
            <PastPlaces
              lang={lang}
              written={JSON.stringify([values.city, values.venue])}
              onPick={(place) => {
                set("city", place.city);
                set("venue", place.venue);
              }}
            />
          )}
          <LocalizedField
            lang={lang}
            label={en ? "Town" : "Град"}
            value={values.city}
            onChange={(city) => set("city", city)}
            messages={errors.city}
            maxLength={120}
            placeholder={{ bg: "Пловдив", en: "Plovdiv" }}
          />
          <LocalizedField
            lang={lang}
            label={en ? "Venue" : "Зала или сцена"}
            value={values.venue}
            onChange={(venue) => set("venue", venue)}
            messages={errors.venue}
            maxLength={200}
            placeholder={{ bg: "Античен театър", en: "Ancient Theatre" }}
          />
        </Section>

        <Section title={en ? "Tell them more" : "Разкажи повече"}>
          <LocalizedField
            lang={lang}
            label={en ? "A short note" : "Кратка бележка"}
            value={values.note}
            onChange={(note) => set("note", note)}
            messages={errors.note}
            maxLength={200}
            isOptional
            hint={
              en
                ? "Stands beside the town in the list of concerts."
                : "Стои до града в списъка с концертите."
            }
          />
          <LocalizedField
            lang={lang}
            label={en ? "Description" : "Описание"}
            value={values.description}
            onChange={(description) => set("description", description)}
            messages={errors.description}
            maxLength={2000}
            rows={5}
            isOptional
            hint={en ? "Shown on the concert's own page." : "Вижда се на страницата на самия концерт."}
          />
        </Section>

        <Section title={en ? "Tickets and address" : "Билети и адрес"}>
          <TextField
            label={en ? "Where tickets are sold" : "Къде се продават билети"}
            type="url"
            inputMode="url"
            value={values.ticketUrl}
            onChange={(ticketUrl) => set("ticketUrl", ticketUrl)}
            messages={errors.ticketUrl}
            maxLength={400}
            placeholder="https://"
            isOptional
            optionalWord={en ? "optional" : "по желание"}
            hint={
              en
                ? "Visitors get a Tickets button that leads there."
                : "Посетителите ще имат бутон „Билети“, който води там."
            }
          />
          <TextField
            label={en ? "Address of the page" : "Адрес на страницата"}
            prefix="/concerts/"
            value={slug}
            onChange={(text) => set("slug", text)}
            messages={errors.slug}
            maxLength={120}
            hint={
              en
                ? "Made by itself from the date and the town. No need to touch it."
                : "Прави се сам от датата и града. Няма нужда да го пипаш."
            }
          />
        </Section>
      </div>

      <ConcertPreview lang={lang} values={values} startsAt={startsAt} />

      <SaveBar lang={lang} isNew={concert === undefined} isDirty={editor.isDirty} outcome={editor.outcome}>
        <Switch lang={lang} isOn={values.isPublished} onChange={(isOn) => set("isPublished", isOn)} />
      </SaveBar>
    </form>
  );
}
