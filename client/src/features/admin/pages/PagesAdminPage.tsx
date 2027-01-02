import { Thing } from "../../../components/things/Thing";
import { use, useCallback, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { listAdminPhotos } from "../../../api/adminPhotos";
import type { FieldErrors } from "../../../api/client";
import { getSite, saveWords } from "../../../api/site";
import type { Lang, Localized, PhotoAdminItem } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { FIRST_WORDS, SiteChangeContext, SiteContext, type WordKey } from "../../../site/siteContext";
import a from "../../../styles/admin.module.css";
import f from "../../../styles/adminForm.module.css";
import { Section } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { Search, Segments } from "../ui/ListTools";
import { LocalizedField } from "../ui/LocalizedField";
import { PageHead } from "../ui/PageHead";
import { SaveBar } from "../ui/SaveBar";
import { LoadError, Skeleton } from "../ui/States";
import { useEditor } from "../ui/useEditor";
import { useLoad } from "../ui/useLoad";
import { useSegment } from "../ui/useSegment";
import { ALL_KEYS, NOTES, PART, partOf, PARTS, PLACES } from "./notes";
import styles from "./Pages.module.css";
import { PhotoPlaces } from "./PhotoPlaces";

type Words = Record<WordKey, Localized>;

/** From here on a text is given more than one line to be written in. */
const SHORT = 70;

/**
 * Every page of the site, with everything on it that is not a concert, a song,
 * a story or a photograph of the gallery: what is written where, and which
 * photograph stands there.
 */
export function PagesAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const change = use(SiteChangeContext);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [site, photos] = await Promise.all([getSite(signal), listAdminPhotos(signal)]);
      // This tab may have been open since before the last change.
      change(site);
      return { photos };
    },
    [change],
  );
  const { state, reload, change: edit } = useLoad(load);
  const add = useCallback((photo: PhotoAdminItem) => edit(({ photos }) => ({ photos: [...photos, photo] })), [edit]);
  const [part, setPart] = useSegment(PARTS);
  const { at } = PART[part];
  usePageTitle(en ? "Pages" : "Страници", lang);

  return (
    <section>
      <PageHead title={en ? "Pages" : "Страници"} thing={<Thing name="quill" sizes="340px" />}>
        {at !== undefined && (
          <a href={at} target="_blank" rel="noopener" className="btn btn-quiet">
            <Icon name="out" size={16} />
            {en ? "On the site" : "На сайта"}
          </a>
        )}
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} rows={3} shape="block" />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}
      {state.status === "ready" && (
        <Editor lang={lang} photos={state.data.photos} onPhoto={add} part={part} setPart={setPart} />
      )}
    </section>
  );
}

function Editor({
  lang,
  photos,
  onPhoto,
  part,
  setPart,
}: {
  lang: Lang;
  photos: PhotoAdminItem[];
  onPhoto: (photo: PhotoAdminItem) => void;
  part: (typeof PARTS)[number];
  setPart: (part: (typeof PARTS)[number]) => void;
}) {
  const en = lang === "en";
  const form = useRef<HTMLFormElement>(null);
  const site = use(SiteContext);
  const change = use(SiteChangeContext);
  const [asked, setAsked] = useState("");

  // All the pages are one form. Going from one to another loses nothing, and
  // one press saves whatever was changed on any of them.
  const editor = useEditor(() => wordsOf(site.words), lang, form);
  const { values, set, errors } = editor;

  const sought = asked.trim().toLowerCase();
  const shown = useMemo(
    () =>
      ALL_KEYS.filter((key) =>
        sought === ""
          ? partOf(key) === part
          : [values[key].bg, values[key].en, NOTES[key][lang]].some((text) => text.toLowerCase().includes(sought)),
      ),
    [sought, part, values, lang],
  );

  function check(): FieldErrors {
    const empty = ALL_KEYS.filter((key) => values[key].bg.trim() === "" && !FIRST_WORDS[key].optional);
    // What is wrong may be on a page that is not being looked at.
    if (empty.length > 0 && !empty.some((key) => shown.includes(key))) {
      setAsked("");
      setPart(partOf(empty[0]));
    }
    return Object.fromEntries(empty.map((key) => [key, ["BgRequired"]]));
  }

  async function save(): Promise<Words> {
    const before = wordsOf(site.words);
    const changed = ALL_KEYS.filter((key) => !isSame(values[key], before[key]));
    const saved = await saveWords(Object.fromEntries(changed.map((key) => [key, values[key]])));
    change(saved);
    return wordsOf(saved.words);
  }

  const places = PLACES[part];
  const more = PART[part].more;

  return (
    <form ref={form} onSubmit={(event) => void editor.submit(event, check, save)} className={f.main} noValidate>
      <div className={`${a.tools} ${styles.tools}`}>
        <Search lang={lang} value={asked} onChange={setAsked} />
        {sought === "" && (
          <Segments
            label={en ? "Which page" : "Коя страница"}
            shown={part}
            onShow={setPart}
            segments={PARTS.map((key) => ({ key, label: PART[key].name[lang] }))}
          />
        )}
      </div>

      {sought === "" && places !== undefined && (
        <Section
          title={en ? "Photographs" : "Снимки"}
          about={
            en
              ? "Press one to put another in its place. It is changed at once."
              : "Натисни снимка, за да сложиш друга на мястото ѝ. Сменя се веднага."
          }
        >
          <PhotoPlaces lang={lang} places={places} photos={photos} onPhoto={onPhoto} />
        </Section>
      )}

      {shown.length > 0 && (
        <Section
          title={en ? "Texts" : "Текстове"}
          about={
            sought === ""
              ? en
                ? "Everything written on this page. Where it says so, a text may be left empty and is then not shown."
                : "Всичко, което пише на тази страница. Където е по желание, може да остане празно и не се показва."
              : undefined
          }
        >
          {shown.map((key) => (
            <Word
              key={key}
              lang={lang}
              name={key}
              where={sought === "" ? undefined : PART[partOf(key)].name[lang]}
              value={values[key]}
              onChange={(text) => set(key, text)}
              messages={errors[key]}
            />
          ))}
        </Section>
      )}

      {shown.length === 0 && (
        <p className={styles.none}>{en ? "Nothing on the site says that." : "Никъде на сайта не пише това."}</p>
      )}

      {sought === "" && more !== undefined && (
        <Link to={more.to} className={styles.more}>
          {more.text[lang]}
          <Icon name="right" size={18} />
        </Link>
      )}

      <SaveBar lang={lang} isDirty={editor.isDirty} outcome={editor.outcome} />
    </form>
  );
}

function Word({
  lang,
  name,
  where,
  value,
  onChange,
  messages,
}: {
  lang: Lang;
  name: WordKey;
  /** The page it is on, when texts of several pages stand together. */
  where: string | undefined;
  value: Localized;
  onChange: (value: Localized) => void;
  messages: string[] | undefined;
}) {
  const en = lang === "en";
  const first = FIRST_WORDS[name];
  const isFirst = isSame(value, first);
  const rows = first.paragraphs ? 16 : Math.max(first.bg.length, first.en.length) > SHORT ? 2 : undefined;
  const label = NOTES[name][lang];

  return (
    <div className={styles.word}>
      <LocalizedField
        lang={lang}
        label={where === undefined ? label : `${where} · ${label}`}
        value={value}
        onChange={onChange}
        messages={messages}
        maxLength={first.paragraphs ? 12_000 : 600}
        isOptional={first.optional}
        rows={rows}
        hint={
          first.paragraphs
            ? en
              ? "A blank line starts a new paragraph, # before a line makes it a heading, and [words](address) becomes a link."
              : "Празен ред започва нов абзац, # пред реда го прави заглавие, а [думи](адрес) става връзка."
            : undefined
        }
      />
      {!isFirst && (
        <button type="button" className={styles.back} onClick={() => onChange({ bg: first.bg, en: first.en })}>
          {en ? "Put the first text back" : "Върни първоначалния текст"}
        </button>
      )}
    </div>
  );
}

const isSame = (one: Localized, other: Localized) => one.bg === other.bg && one.en === other.en;

/** Every text as it stands: the changed ones over the first ones. */
function wordsOf(changed: Partial<Record<string, Localized>>): Words {
  return Object.fromEntries(
    ALL_KEYS.map((key) => {
      const { bg, en } = changed[key] ?? FIRST_WORDS[key];
      return [key, { bg, en }];
    }),
  ) as Words;
}
