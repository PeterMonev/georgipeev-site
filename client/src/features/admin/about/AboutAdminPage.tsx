import { useEffect, useState, type FormEvent } from "react";
import { getAdminAbout, saveAbout } from "../../../api/adminAbout";
import { ApiError, type FieldErrors } from "../../../api/client";
import { translateErrors } from "../../../api/errorMessages";
import type { AboutAdminDetail, AboutInput, Lang, Localized } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { FieldError } from "../../../components/FieldError";
import { LocalizedField } from "../../../components/LocalizedField";
import a from "../../../styles/admin.module.css";
import f from "../../../styles/form.module.css";

/** The links, in the order they are shown on the site. */
const SERVICES = [
  { key: "spotifyUrl", bg: "Spotify", en: "Spotify" },
  { key: "appleMusicUrl", bg: "Apple Music", en: "Apple Music" },
  { key: "youTubeUrl", bg: "YouTube", en: "YouTube" },
  { key: "instagramUrl", bg: "Instagram", en: "Instagram" },
  { key: "facebookUrl", bg: "Facebook", en: "Facebook" },
] as const;

type ServiceKey = (typeof SERVICES)[number]["key"];

type FormValues = {
  bio: Localized;
  /** Every address as a string: an empty one is cleared, not missing. */
  links: Record<ServiceKey, string>;
};

type Load =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; profile: AboutAdminDetail };

type Outcome =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "saved" }
  | { status: "failed"; errors: FieldErrors };

export function AboutAdminPage({ lang }: { lang: Lang }) {
  const en = lang === "en";

  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [values, setValues] = useState<FormValues | null>(null);
  const [version, setVersion] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>({ status: "idle" });
  usePageTitle(en ? "Biography and links" : "Биография и връзки", lang);

  useEffect(() => {
    const controller = new AbortController();

    getAdminAbout(controller.signal)
      .then((profile) => {
        setLoad({ status: "ready", profile });
        setValues(toForm(profile));
        setVersion(profile.version);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLoad({ status: "error" });
      });

    return () => controller.abort();
    // Loaded once: the profile is the same in both languages, and the form
    // edits both halves of it at the same time.
  }, []);

  const errors: FieldErrors = outcome.status === "failed" ? outcome.errors : {};

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (values === null) return;

    setOutcome({ status: "submitting" });

    const input: AboutInput = {
      bio: { bg: values.bio.bg.trim(), en: values.bio.en.trim() },
      spotifyUrl: clean(values.links.spotifyUrl),
      appleMusicUrl: clean(values.links.appleMusicUrl),
      youTubeUrl: clean(values.links.youTubeUrl),
      instagramUrl: clean(values.links.instagramUrl),
      facebookUrl: clean(values.links.facebookUrl),
      version,
    };

    try {
      const saved = await saveAbout(input);
      // The new row version, so a second save in the same sitting is not
      // mistaken for someone else's edit.
      setVersion(saved.version);
      setOutcome({ status: "saved" });
    } catch (caught: unknown) {
      setOutcome({ status: "failed", errors: describeFailure(caught, lang) });
    }
  }

  return (
    <section>
      <div className={a.head}>
        <div>
          <p className="kicker">{en ? "Admin" : "Админ"}</p>
          <h2>{en ? "Biography and links" : "Биография и връзки"}</h2>
        </div>
      </div>

      {load.status === "loading" && <p>{en ? "Loading…" : "Зарежда се…"}</p>}

      {load.status === "error" && (
        <p role="alert" className="alert">
          {en ? "Could not load the profile." : "Профилът не се зареди."}
        </p>
      )}

      {load.status === "ready" && values !== null && (
        <form onSubmit={handleSubmit} className={f.form}>
          <LocalizedField
            label={en ? "Biography" : "Биография"}
            value={values.bio}
            onChange={(bio) => setValues({ ...values, bio })}
            messages={errors.bio}
            maxLength={6000}
            rows={14}
            required
          />
          <small className={f.hint}>
            {en
              ? "A blank line starts a new paragraph."
              : "Празен ред започва нов абзац."}
          </small>

          <fieldset className={f.pair}>
            <legend className={f.legend}>{en ? "Links" : "Връзки"}</legend>

            {SERVICES.map((service) => (
              <div key={service.key}>
                <label className={f.field}>
                  <span>{en ? service.en : service.bg}</span>
                  <input
                    type="url"
                    value={values.links[service.key]}
                    onChange={(event) =>
                      setValues({
                        ...values,
                        links: { ...values.links, [service.key]: event.target.value },
                      })
                    }
                    maxLength={400}
                    placeholder="https://"
                  />
                </label>
                <FieldError messages={errors[service.key]} />
              </div>
            ))}
          </fieldset>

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
      )}
    </section>
  );
}

function toForm(profile: AboutAdminDetail): FormValues {
  return {
    bio: profile.bio,
    links: {
      spotifyUrl: profile.spotifyUrl ?? "",
      appleMusicUrl: profile.appleMusicUrl ?? "",
      youTubeUrl: profile.youTubeUrl ?? "",
      instagramUrl: profile.instagramUrl ?? "",
      facebookUrl: profile.facebookUrl ?? "",
    },
  };
}

const clean = (url: string): string | null => (url.trim() === "" ? null : url.trim());

function describeFailure(caught: unknown, lang: Lang): FieldErrors {
  const en = lang === "en";

  if (caught instanceof ApiError) {
    switch (caught.status) {
      case 400:
        return translateErrors(caught.errors, lang);

      case 409:
        return {
          form: [
            en
              ? "Someone else saved this meanwhile. Reload the page and write the change again."
              : "Някой друг е записал междувременно. Презареди страницата и напиши промяната пак.",
          ],
        };

      case 401:
        return {
          form: [en ? "Sign in again." : "Влез отново."],
        };
    }
  }

  return { form: [en ? "Could not save." : "Не се записа."] };
}
