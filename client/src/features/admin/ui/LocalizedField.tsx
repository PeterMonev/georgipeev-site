import { useId, useState, type ChangeEvent } from "react";
import type { Lang, Localized } from "../../../api/types";
import f from "../../../styles/adminForm.module.css";
import { FieldError } from "../../../components/FieldError";

const halves = [
  { key: "bg", name: "БГ" },
  { key: "en", name: "EN" },
] as const;

/**
 * Two inputs that behave as one field: side by side where there is room, and
 * one at a time behind two tabs on a phone, where a form of six such fields
 * would otherwise be twelve. Both are always in the page, so what is written
 * in the one out of sight is neither lost nor left out of the save.
 */
export function LocalizedField({
  lang,
  label,
  value,
  onChange,
  messages,
  maxLength,
  isOptional = false,
  rows,
  hint,
  placeholder,
}: {
  lang: Lang;
  label: string;
  value: Localized;
  onChange: (value: Localized) => void;
  messages: string[] | undefined;
  maxLength: number;
  /** Only the Bulgarian is ever asked for; this says that not even it is. */
  isOptional?: boolean;
  /** Given, the halves are textareas of this height; omitted, single-line inputs. */
  rows?: number;
  hint?: string;
  placeholder?: Localized;
}) {
  const en = lang === "en";
  const id = useId();
  const [shown, setShown] = useState<keyof Localized>("bg");

  const isInvalid = messages !== undefined && messages.length > 0;
  // Visitors read the Bulgarian until there is an English text, so this is a
  // reminder and never a mistake.
  const awaitsEnglish = value.bg.trim() !== "" && value.en.trim() === "";

  const input = (key: keyof Localized) => {
    const shared = {
      id: `${id}-${key}`,
      value: value[key],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ ...value, [key]: event.target.value }),
      maxLength,
      // An example in an empty field helps. Beside "Варна" already written, a
      // grey "Plovdiv" would only look like an answer.
      placeholder: value.bg === "" ? placeholder?.[key] : undefined,
      // The language of the text, for spelling and for reading it out.
      lang: key,
      "aria-invalid": isInvalid && key === "bg",
      "aria-describedby": `${id}-more`,
    };

    // The box grows with the text where the browser can do that, and then no
    // longer listens to `rows`; the least height is said in the same lines.
    return rows === undefined ? (
      <input type="text" {...shared} />
    ) : (
      <textarea rows={rows} style={{ minHeight: `calc(${rows} * 1.5em + 24px)` }} {...shared} />
    );
  };

  return (
    <div className={f.pair} role="group" aria-labelledby={`${id}-label`}>
      <div className={f.pairHead}>
        <span id={`${id}-label`} className={f.legend}>
          {label}
          {isOptional && <em>{en ? "optional" : "по желание"}</em>}
        </span>
        <div className={f.tabs}>
          {halves.map(({ key, name }) => (
            <button key={key} type="button" aria-pressed={shown === key} onClick={() => setShown(key)}>
              {name}
              {key === "en" && awaitsEnglish && (
                <span className={f.waiting} role="img" aria-label={en ? "not translated" : "няма превод"} />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className={f.halves} data-shown={shown}>
        {halves.map(({ key, name }) => (
          <div key={key} className={f.half} data-half={key}>
            <label htmlFor={`${id}-${key}`}>
              {name}
              {key === "en" && awaitsEnglish && <em>{en ? "no translation yet" : "още няма превод"}</em>}
            </label>
            {input(key)}
            {/* Said only when it starts to matter: nobody counts a short title. */}
            {value[key].length > maxLength * 0.8 && (
              <small className={f.length}>
                {value[key].length} / {maxLength}
              </small>
            )}
          </div>
        ))}
      </div>

      <div id={`${id}-more`}>
        <FieldError messages={messages} />
        {!isInvalid && hint !== undefined && <small className={f.hint}>{hint}</small>}
      </div>
    </div>
  );
}
