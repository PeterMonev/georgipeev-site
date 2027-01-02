import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { createStory, updateStory } from "../../../api/adminNews";
import type { FieldErrors } from "../../../api/client";
import type { Lang, Localized, NewsAdminDetail, NewsInput } from "../../../api/types";
import { formatDate } from "../../../lib/dates";
import { slugify } from "../../../lib/slugify";
import { fromSofiaLocal } from "../../../lib/sofiaTime";
import f from "../../../styles/adminForm.module.css";
import { Section, TextField } from "../ui/Field";
import { LocalizedField } from "../ui/LocalizedField";
import { Preview, Written } from "../ui/Preview";
import p from "../ui/Preview.module.css";
import { SaveBar } from "../ui/SaveBar";
import { Switch } from "../ui/Switch";
import { cleanUrl, isSlug, isUrl } from "../ui/url";
import { useEditor } from "../ui/useEditor";
import { sofiaDay } from "../ui/when";

type FormValues = {
  /** null until edited: the address is then derived from the Bulgarian title. */
  slug: string | null;
  /** "2026-09-11" — a story is a day, so the input is a date, not a datetime. */
  publishedAt: string;
  title: Localized;
  summary: Localized;
  body: Localized;
  link: string;
  isPublished: boolean;
};

const empty: Localized = { bg: "", en: "" };
const longestSlug = 120;

function initialValues(story: NewsAdminDetail | undefined): FormValues {
  if (story === undefined) {
    return {
      slug: null,
      publishedAt: sofiaDay(new Date().toISOString()),
      title: empty,
      summary: empty,
      body: empty,
      link: "",
      isPublished: false,
    };
  }

  return {
    slug: story.slug,
    publishedAt: sofiaDay(story.publishedAt),
    title: story.title,
    summary: story.summary,
    body: story.body,
    link: story.link ?? "",
    isPublished: story.isPublished,
  };
}

const trim = (text: Localized): Localized => ({ bg: text.bg.trim(), en: text.en.trim() });

export function NewsForm({
  lang,
  story,
  onSaved,
}: {
  lang: Lang;
  story?: NewsAdminDetail;
  /** Told what is now stored, for what stands around the form. */
  onSaved?: (story: NewsAdminDetail) => void;
}) {
  const en = lang === "en";
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const [version, setVersion] = useState(story?.version ?? 0);

  const editor = useEditor(() => initialValues(story), lang, form);
  const { values, set, errors } = editor;

  // The address follows the Bulgarian title until someone edits it by hand.
  const slug = values.slug ?? slugify(values.title.bg).slice(0, longestSlug).replace(/-+$/, "");
  // A date becomes the start of that day in Sofia.
  const publishedAt = values.publishedAt === "" ? null : fromSofiaLocal(`${values.publishedAt}T00:00`);

  function check(): FieldErrors {
    const problems: FieldErrors = {};
    if (values.title.bg.trim() === "") problems.title = ["BgRequired"];
    if (values.summary.bg.trim() === "") problems.summary = ["BgRequired"];
    if (publishedAt === null) problems.publishedAt = [values.publishedAt === "" ? "Required" : "InvalidDate"];
    if (!isUrl(cleanUrl(values.link))) problems.link = ["InvalidUrl"];
    if (problems.title === undefined && !isSlug(slug)) problems.slug = ["InvalidSlug"];
    return problems;
  }

  async function save(): Promise<FormValues | undefined> {
    const input: NewsInput = {
      slug,
      publishedAt: publishedAt ?? "",
      title: trim(values.title),
      summary: trim(values.summary),
      body: trim(values.body),
      link: cleanUrl(values.link),
      isPublished: values.isPublished,
      version,
    };

    if (story === undefined) {
      await createStory(input);
      await navigate("/admin/news");
      return undefined;
    }

    const saved = await updateStory(story.id, input);
    setVersion(saved.version);
    onSaved?.(saved);
    return initialValues(saved);
  }

  return (
    <form ref={form} onSubmit={(event) => void editor.submit(event, check, save)} className={f.editor} noValidate>
      <div className={f.main}>
        <Section title={en ? "What happened" : "Какво се случи"}>
          <LocalizedField
            lang={lang}
            label={en ? "Title" : "Заглавие"}
            value={values.title}
            onChange={(title) => set("title", title)}
            messages={errors.title}
            maxLength={200}
          />
          <LocalizedField
            lang={lang}
            label={en ? "In short" : "Накратко"}
            value={values.summary}
            onChange={(summary) => set("summary", summary)}
            messages={errors.summary}
            maxLength={400}
            rows={3}
            hint={
              en
                ? "One or two sentences. They stand in the list, and under the link when somebody shares it."
                : "Едно-две изречения. Те се виждат в списъка и когато някой сподели новината."
            }
          />
          <LocalizedField
            lang={lang}
            label={en ? "The whole story" : "Цялата новина"}
            value={values.body}
            onChange={(body) => set("body", body)}
            messages={errors.body}
            maxLength={8000}
            rows={9}
            isOptional
            hint={en ? "A blank line starts a new paragraph." : "Празен ред започва нов абзац."}
          />
        </Section>

        <Section title={en ? "Date, link and address" : "Дата, линк и адрес"}>
          <div className={f.row}>
            <TextField
              label={en ? "Date" : "Дата"}
              type="date"
              value={values.publishedAt}
              onChange={(date) => set("publishedAt", date)}
              messages={errors.publishedAt}
            />
            <TextField
              label={en ? "Link to more" : "Линк към още"}
              type="url"
              inputMode="url"
              value={values.link}
              onChange={(link) => set("link", link)}
              messages={errors.link}
              maxLength={400}
              placeholder="https://"
              isOptional
              optionalWord={en ? "optional" : "по желание"}
              hint={en ? "An interview, a video, an article." : "Интервю, видео, статия."}
            />
          </div>
          <TextField
            label={en ? "Address of the page" : "Адрес на страницата"}
            prefix="/news/"
            value={slug}
            onChange={(text) => set("slug", text)}
            messages={errors.slug}
            maxLength={longestSlug}
            hint={
              en
                ? "Made by itself from the title. No need to touch it."
                : "Прави се сам от заглавието. Няма нужда да го пипаш."
            }
          />
        </Section>
      </div>

      <Preview lang={lang}>
        {(read, shown) => {
          const body = read(values.body);

          return (
            <>
              <div className={p.story}>
                <time>
                  {publishedAt === null ? (
                    <Written text="" instead={shown === "en" ? "date" : "дата"} />
                  ) : (
                    formatDate(publishedAt, shown)
                  )}
                </time>
                <div className={p.title}>
                  <Written text={read(values.title)} instead={shown === "en" ? "Title" : "Заглавие"} />
                </div>
                <p className={p.line}>
                  <Written
                    text={read(values.summary)}
                    instead={shown === "en" ? "One or two sentences about it." : "Едно-две изречения за нея."}
                  />
                </p>
              </div>
              {body !== "" && <p className={p.text}>{body}</p>}
            </>
          );
        }}
      </Preview>

      <SaveBar lang={lang} isNew={story === undefined} isDirty={editor.isDirty} outcome={editor.outcome}>
        <Switch lang={lang} isOn={values.isPublished} onChange={(isOn) => set("isPublished", isOn)} />
      </SaveBar>
    </form>
  );
}
