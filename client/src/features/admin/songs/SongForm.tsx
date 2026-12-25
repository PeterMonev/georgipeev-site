import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { createSong, updateSong } from "../../../api/adminSongs";
import { ApiError, type FieldErrors } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { Lang, Localized, SongAdminDetail, SongInput } from "../../../api/types";
import { FieldError } from "../../../components/FieldError";
import { LocalizedField } from "../../../components/LocalizedField";
import f from "../../../styles/form.module.css";

type FormValues = {
  title: Localized;
  /** Whatever was pasted: an address or a bare id. The server keeps the id. */
  youTube: string;
  spotifyUrl: string;
  /** A string, because an empty number input is "" and not zero. */
  year: string;
  isPublished: boolean;
};

type Outcome =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "saved" }
  | { status: "failed"; errors: FieldErrors };

const empty: Localized = { bg: "", en: "" };

function initialValues(song: SongAdminDetail | undefined): FormValues {
  if (song === undefined) {
    return { title: empty, youTube: "", spotifyUrl: "", year: "", isPublished: false };
  }

  return {
    title: song.title,
    youTube: song.youTubeId,
    spotifyUrl: song.spotifyUrl ?? "",
    year: song.year === null ? "" : String(song.year),
    isPublished: song.isPublished,
  };
}

export function SongForm({ lang, song }: { lang: Lang; song?: SongAdminDetail }) {
  const en = lang === "en";
  const navigate = useNavigate();

  const [values, setValues] = useState<FormValues>(() => initialValues(song));
  const [version, setVersion] = useState(song?.version ?? 0);
  const [outcome, setOutcome] = useState<Outcome>({ status: "idle" });

  const errors: FieldErrors = outcome.status === "failed" ? outcome.errors : {};

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ status: "submitting" });

    const input: SongInput = {
      title: { bg: values.title.bg.trim(), en: values.title.en.trim() },
      youTube: values.youTube.trim(),
      spotifyUrl: values.spotifyUrl.trim() === "" ? null : values.spotifyUrl.trim(),
      year: values.year === "" ? null : Number(values.year),
      isPublished: values.isPublished,
      version,
    };

    try {
      if (song === undefined) {
        await createSong(input);
        await navigate("/admin/songs");
        return;
      }

      const saved = await updateSong(song.id, input);
      setVersion(saved.version);
      // The server keeps the id, not the address that was pasted: show what
      // was actually stored rather than what was typed.
      set("youTube", saved.youTubeId);
      setOutcome({ status: "saved" });
    } catch (caught: unknown) {
      setOutcome({ status: "failed", errors: describeFailure(caught, lang) });
    }
  }

  return (
    <form onSubmit={handleSubmit} className={f.form}>
      <LocalizedField
        label={en ? "Title" : "Заглавие"}
        value={values.title}
        onChange={(title) => set("title", title)}
        messages={errors.title}
        maxLength={200}
        required
      />

      <label className={f.field}>
        <span>{en ? "YouTube" : "YouTube"}</span>
        <input
          value={values.youTube}
          onChange={(event) => set("youTube", event.target.value)}
          maxLength={400}
          placeholder="https://www.youtube.com/watch?v=…"
          required
        />
      </label>
      <small className={f.hint}>
        {en
          ? "Paste the address from the browser or the share button; only the video id is kept."
          : "Постави адреса от браузъра или от бутона за споделяне; пази се само номерът на видеото."}
      </small>
      <FieldError messages={errors.youTube} />

      <div className={f.halves}>
        <label className={f.field}>
          <span>{en ? "Spotify" : "Spotify"}</span>
          <input
            type="url"
            value={values.spotifyUrl}
            onChange={(event) => set("spotifyUrl", event.target.value)}
            maxLength={400}
          />
        </label>

        <label className={f.field}>
          <span>{en ? "Year" : "Година"}</span>
          <input
            type="number"
            value={values.year}
            onChange={(event) => set("year", event.target.value)}
            min={1950}
            max={2100}
          />
        </label>
      </div>
      <FieldError messages={errors.spotifyUrl} />
      <FieldError messages={errors.year} />

      <label className={f.check}>
        <input
          type="checkbox"
          checked={values.isPublished}
          onChange={(event) => set("isPublished", event.target.checked)}
        />
        {en ? "Published" : "Публикувана"}
      </label>

      <FieldError messages={errors.form} />
      {outcome.status === "saved" && (
        <p role="status" className="status">
          {en ? "Saved." : "Записано."}
        </p>
      )}

      <div className={f.actions}>
        <button type="submit" className="btn" disabled={outcome.status === "submitting"}>
          {outcome.status === "submitting"
            ? en ? "Saving…" : "Запис…"
            : en ? "Save" : "Запази"}
        </button>
      </div>
    </form>
  );
}

function describeFailure(caught: unknown, lang: Lang): FieldErrors {
  const en = lang === "en";

  if (caught instanceof ApiError) {
    switch (caught.status) {
      case 400:
        return translateErrors(caught.errors, lang);

      case 404:
        return { form: [en ? "This song has been deleted." : "Тази песен е изтрита."] };

      case 409:
        return {
          form: [
            en
              ? "Someone else saved this meanwhile. Reload the page and write the change again."
              : "Някой друг е записал междувременно. Презареди страницата и напиши промяната пак.",
          ],
        };
    }
  }

  return { form: [en ? "Could not save." : "Не се записа."] };
}
