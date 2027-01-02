import { HisMirror } from "../DressingRoom";
import { use, useRef, useState } from "react";
import { getAdminAbout, saveAbout } from "../../../api/adminAbout";
import type { FieldErrors } from "../../../api/client";
import type { AboutAdminDetail, AboutInput, Lang, Localized } from "../../../api/types";
import { readBiography } from "../../../lib/biography";
import { usePageTitle } from "../../../lib/usePageTitle";
import f from "../../../styles/adminForm.module.css";
import { AboutRefreshContext } from "../../about/aboutContext";
import { Section, TextField } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { LocalizedField } from "../ui/LocalizedField";
import { PageHead } from "../ui/PageHead";
import { Preview, Written } from "../ui/Preview";
import p from "../ui/Preview.module.css";
import { SaveBar } from "../ui/SaveBar";
import { LoadError, Skeleton } from "../ui/States";
import { cleanUrl, isUrl } from "../ui/url";
import { useEditor } from "../ui/useEditor";
import { useLoad } from "../ui/useLoad";
import styles from "./About.module.css";

/** The links, in the order they are shown on the site, and where each one lives. */
const SERVICES = [
  { key: "spotifyUrl", name: "Spotify", host: "spotify.com", example: "https://open.spotify.com/artist/…" },
  { key: "appleMusicUrl", name: "Apple Music", host: "music.apple.com", example: "https://music.apple.com/…" },
  { key: "youTubeUrl", name: "YouTube", host: "youtube.com", example: "https://www.youtube.com/@…" },
  { key: "instagramUrl", name: "Instagram", host: "instagram.com", example: "https://www.instagram.com/…" },
  { key: "facebookUrl", name: "Facebook", host: "facebook.com", example: "https://www.facebook.com/…" },
] as const;

type ServiceKey = (typeof SERVICES)[number]["key"];

type FormValues = {
  bio: Localized;
} & Record<ServiceKey, string>;

const initialValues = (profile: AboutAdminDetail): FormValues => ({
  bio: profile.bio,
  spotifyUrl: profile.spotifyUrl ?? "",
  appleMusicUrl: profile.appleMusicUrl ?? "",
  youTubeUrl: profile.youTubeUrl ?? "",
  instagramUrl: profile.instagramUrl ?? "",
  facebookUrl: profile.facebookUrl ?? "",
});

/** An address in the wrong box is easy to paste and hard to notice. */
function isElsewhere(url: string | null, host: string): boolean {
  return url !== null && isUrl(url) && !url.toLowerCase().includes(host.replace(".com", "."));
}

export function AboutAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, reload } = useLoad(getAdminAbout);
  usePageTitle(en ? "About and links" : "За мен и връзки", lang);

  return (
    <section>
      <PageHead title={en ? "About and links" : "За мен и връзки"} thing={<HisMirror lang={lang} />}>
        <a href="/about" target="_blank" rel="noopener" className="btn btn-quiet">
          <Icon name="out" size={16} />
          {en ? "On the site" : "На сайта"}
        </a>
      </PageHead>

      {state.status === "loading" && <Skeleton lang={lang} rows={2} shape="block" />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}
      {state.status === "ready" && <AboutForm lang={lang} profile={state.data} />}
    </section>
  );
}

function AboutForm({ lang, profile }: { lang: Lang; profile: AboutAdminDetail }) {
  const en = lang === "en";
  const form = useRef<HTMLFormElement>(null);
  // The row version, so a second save in the same sitting is not mistaken for
  // someone else's edit.
  const [version, setVersion] = useState(profile.version);
  const refreshSite = use(AboutRefreshContext);
  const editor = useEditor(() => initialValues(profile), lang, form);
  const { values, set, errors } = editor;

  function check(): FieldErrors {
    const problems: FieldErrors = {};
    if (values.bio.bg.trim() === "") problems.bio = ["BgRequired"];
    for (const { key } of SERVICES) {
      if (!isUrl(cleanUrl(values[key]))) problems[key] = ["InvalidUrl"];
    }
    return problems;
  }

  async function save(): Promise<FormValues> {
    const input: AboutInput = {
      bio: { bg: values.bio.bg.trim(), en: values.bio.en.trim() },
      spotifyUrl: cleanUrl(values.spotifyUrl),
      appleMusicUrl: cleanUrl(values.appleMusicUrl),
      youTubeUrl: cleanUrl(values.youTubeUrl),
      instagramUrl: cleanUrl(values.instagramUrl),
      facebookUrl: cleanUrl(values.facebookUrl),
      version,
    };

    const saved = await saveAbout(input);
    setVersion(saved.version);
    // The site behind this desk read the biography once, when it was opened.
    refreshSite();
    return initialValues(saved);
  }

  return (
    <form ref={form} onSubmit={(event) => void editor.submit(event, check, save)} className={f.editor} noValidate>
      <div className={f.main}>
        <Section
          title={en ? "The biography" : "Биографията"}
          about={
            en
              ? "Write it the way you would tell it to somebody after a concert."
              : "Напиши я така, както би я разказал на някого след концерт."
          }
        >
          <LocalizedField
            lang={lang}
            label={en ? "About me" : "За мен"}
            value={values.bio}
            onChange={(bio) => set("bio", bio)}
            messages={errors.bio}
            maxLength={6000}
            rows={12}
            hint={
              en
                ? "A blank line starts a new paragraph. # before a line makes it a heading. Lines like 2019 – The Voice become a list of years, and lines like Voice: tenor under the first paragraph stand beside the portrait."
                : "Празен ред започва нов абзац. # пред реда го прави заглавие. Редове като 2019 – Гласът на България стават списък с години, а редове като Глас: тенор под първия абзац застават до портрета."
            }
          />
        </Section>

        <Section
          title={en ? "Where to listen" : "Къде да те слушат"}
          about={
            en
              ? "They stand at the foot of every page. What is left empty is simply not shown."
              : "Стоят в края на всяка страница. Което оставиш празно, просто не се показва."
          }
        >
          {SERVICES.map((service) => {
            const url = cleanUrl(values[service.key]);

            return (
              <div key={service.key} className={styles.link}>
                <TextField
                  label={service.name}
                  type="url"
                  inputMode="url"
                  value={values[service.key]}
                  onChange={(text) => set(service.key, text)}
                  messages={errors[service.key]}
                  maxLength={400}
                  placeholder={service.example}
                  hint={
                    isElsewhere(url, service.host) ? (
                      <span className={styles.elsewhere}>
                        {en ? `This does not look like ${service.name}.` : `Това не прилича на ${service.name}.`}
                      </span>
                    ) : undefined
                  }
                />
                {/* The only real proof that an address is right is to open it. */}
                {url !== null && isUrl(url) && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.open}
                    aria-label={en ? `Open ${service.name}` : `Отвори ${service.name}`}
                    title={en ? "Open to check" : "Отвори, за да провериш"}
                  >
                    <Icon name="out" />
                  </a>
                )}
              </div>
            );
          })}
        </Section>
      </div>

      <Preview lang={lang}>
        {(read, shown) => (
          <>
            <div className={p.title}>{shown === "en" ? "Georgi Peev" : "Георги Пеев"}</div>
            <Told text={read(values.bio)} lang={shown} />
            <p className={p.line}>
              {SERVICES.filter((service) => values[service.key].trim() !== "")
                .map((service) => service.name)
                .join(" · ")}
            </p>
          </>
        )}
      </Preview>

      <SaveBar lang={lang} isDirty={editor.isDirty} outcome={editor.outcome} />
    </form>
  );
}

/**
 * The biography taken apart the way the site does it, so that a line meant as a
 * heading is seen to have become one.
 */
function Told({ text, lang }: { text: string; lang: Lang }) {
  const { lead, facts, chapters } = readBiography(text);

  return (
    <div className={styles.told}>
      <p className={p.text}>
        <Written text={lead} instead={lang === "en" ? "The biography will stand here." : "Тук ще стои биографията."} />
      </p>
      {facts.length > 0 && (
        <dl>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {chapters.map((chapter, i) => (
        <section key={i}>
          {chapter.heading !== null && <h3>{chapter.heading}</h3>}
          {chapter.blocks.map((block, b) =>
            block.kind === "words" ? (
              <p key={b}>{block.text}</p>
            ) : (
              block.years.map((year) => (
                <p key={year.when}>
                  <b>{year.when}</b> {year.what}
                </p>
              ))
            ),
          )}
        </section>
      ))}
    </div>
  );
}
