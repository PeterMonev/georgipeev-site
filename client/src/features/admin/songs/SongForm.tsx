import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { createSong, updateSong } from "../../../api/adminSongs";
import type { FieldErrors } from "../../../api/client";
import type { Lang, Localized, SongAdminDetail, SongInput } from "../../../api/types";
import f from "../../../styles/adminForm.module.css";
import { Section, TextField } from "../ui/Field";
import { LocalizedField } from "../ui/LocalizedField";
import { Preview, Written } from "../ui/Preview";
import { BlankSleeve } from "../../songs/BlankSleeve";
import { Sleeve } from "../../songs/Sleeve";
import { SaveBar } from "../ui/SaveBar";
import { Switch } from "../ui/Switch";
import { cleanUrl, isUrl } from "../ui/url";
import { useEditor } from "../ui/useEditor";
import { youTubeId } from "./youTubeId";

type FormValues = {
  title: Localized;
  /** Whatever was pasted: an address or a bare id. The server keeps the id. */
  youTube: string;
  spotifyUrl: string;
  /** A string, because an empty box is "" and not zero. */
  year: string;
  isPublished: boolean;
};

const empty: Localized = { bg: "", en: "" };

function initialValues(song: SongAdminDetail | undefined): FormValues {
  if (song === undefined) {
    return { title: empty, youTube: "", spotifyUrl: "", year: "", isPublished: false };
  }

  return {
    title: song.title,
    // An address again, and not the bare id the server keeps: an address is
    // what a person recognises and can open.
    youTube: `https://youtu.be/${song.youTubeId}`,
    spotifyUrl: song.spotifyUrl ?? "",
    year: song.year === null ? "" : String(song.year),
    isPublished: song.isPublished,
  };
}

export function SongForm({
  lang,
  song,
  onSaved,
}: {
  lang: Lang;
  song?: SongAdminDetail;
  /** Told what is now stored, for what stands around the form. */
  onSaved?: (song: SongAdminDetail) => void;
}) {
  const en = lang === "en";
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const [version, setVersion] = useState(song?.version ?? 0);

  const editor = useEditor(() => initialValues(song), lang, form);
  const { values, set, errors } = editor;
  const video = youTubeId(values.youTube);

  function check(): FieldErrors {
    const problems: FieldErrors = {};
    if (values.youTube.trim() === "") problems.youTube = ["Required"];
    else if (video === null) problems.youTube = ["InvalidYouTube"];
    if (values.title.bg.trim() === "") problems.title = ["BgRequired"];
    if (!isUrl(cleanUrl(values.spotifyUrl))) problems.spotifyUrl = ["InvalidUrl"];
    const year = Number(values.year);
    if (values.year !== "" && !(Number.isInteger(year) && year >= 1950 && year <= 2100)) problems.year = ["OutOfRange"];
    return problems;
  }

  async function save(): Promise<FormValues | undefined> {
    const input: SongInput = {
      title: { bg: values.title.bg.trim(), en: values.title.en.trim() },
      youTube: values.youTube.trim(),
      spotifyUrl: cleanUrl(values.spotifyUrl),
      year: values.year === "" ? null : Number(values.year),
      isPublished: values.isPublished,
      version,
    };

    if (song === undefined) {
      await createSong(input);
      await navigate("/admin/songs");
      return undefined;
    }

    const saved = await updateSong(song.id, input);
    setVersion(saved.version);
    onSaved?.(saved);
    return initialValues(saved);
  }

  return (
    <form ref={form} onSubmit={(event) => void editor.submit(event, check, save)} className={f.editor} noValidate>
      <div className={f.main}>
        <Section
          title={en ? "The video" : "Видеото"}
          about={
            en
              ? "Open the song on YouTube, press Share, copy the address and paste it here."
              : "Отвори песента в YouTube, натисни „Споделяне“, копирай адреса и го постави тук."
          }
        >
          <TextField
            label="YouTube"
            inputMode="url"
            value={values.youTube}
            onChange={(youTube) => set("youTube", youTube)}
            messages={
              // Said as soon as it is pasted, while the other tab is still open.
              errors.youTube ??
              (values.youTube.trim() !== "" && video === null
                ? [en ? "No video can be found in this address." : "В този адрес няма видео от YouTube."]
                : undefined)
            }
            maxLength={400}
            placeholder="https://youtu.be/…"
          />
        </Section>

        <Section title={en ? "The song" : "Песента"}>
          <LocalizedField
            lang={lang}
            label={en ? "Title" : "Заглавие"}
            value={values.title}
            onChange={(title) => set("title", title)}
            messages={errors.title}
            maxLength={200}
          />
          <div className={f.row}>
            <TextField
              label={en ? "Year" : "Година"}
              inputMode="numeric"
              value={values.year}
              onChange={(year) => set("year", year.replace(/\D/g, "").slice(0, 4))}
              messages={errors.year}
              isOptional
              optionalWord={en ? "optional" : "по желание"}
            />
            <TextField
              label="Spotify"
              type="url"
              inputMode="url"
              value={values.spotifyUrl}
              onChange={(spotifyUrl) => set("spotifyUrl", spotifyUrl)}
              messages={errors.spotifyUrl}
              maxLength={400}
              placeholder="https://open.spotify.com/…"
              isOptional
              optionalWord={en ? "optional" : "по желание"}
            />
          </div>
        </Section>
      </div>

      <Preview lang={lang}>
        {(read, shown) => (
          // The sleeve from the site itself, to be looked at only: played
          // here, it would take the sound and the focus away from the form.
          <div inert>
            {video === null ? (
              <BlankSleeve>
                <Written text={read(values.title)} instead={shown === "en" ? "Title" : "Заглавие"} />
              </BlankSleeve>
            ) : (
              <Sleeve
                // Another address is another picture, not the old one until the
                // new one has loaded.
                key={video}
                lang={shown}
                song={{
                  youTubeId: video,
                  title: read(values.title) || (shown === "en" ? "Title" : "Заглавие"),
                  spotifyUrl: values.spotifyUrl.trim() || null,
                  year: values.year === "" ? null : Number(values.year),
                }}
              />
            )}
          </div>
        )}
      </Preview>

      <SaveBar lang={lang} isNew={song === undefined} isDirty={editor.isDirty} outcome={editor.outcome}>
        <Switch lang={lang} isOn={values.isPublished} onChange={(isOn) => set("isPublished", isOn)} />
      </SaveBar>
    </form>
  );
}
