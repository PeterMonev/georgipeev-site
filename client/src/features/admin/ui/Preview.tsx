import { useState, type ReactNode } from "react";
import type { Lang, Localized } from "../../../api/types";
import a from "../../../styles/admin.module.css";
import f from "../../../styles/adminForm.module.css";
import styles from "./Preview.module.css";

/** What a visitor reads: the English where there is one, otherwise the Bulgarian. */
const reader = (lang: Lang) => (text: Localized) =>
  (lang === "en" && text.en.trim() !== "" ? text.en : text.bg).trim();

/**
 * How it will look to visitors, while it is still being written. In both
 * languages, because the English page is the one nobody thinks to check.
 */
export function Preview({
  lang,
  children,
}: {
  lang: Lang;
  children: (read: (text: Localized) => string, lang: Lang) => ReactNode;
}) {
  const en = lang === "en";
  const [shown, setShown] = useState<Lang>(lang);

  return (
    <aside className={`${f.aside} ${styles.preview}`} aria-label={en ? "Preview" : "Преглед"}>
      <div className={styles.head}>
        <h2>{en ? "How visitors will see it" : "Така ще го видят"}</h2>
        <div className={a.segments} role="group" aria-label={en ? "Language" : "Език"}>
          <button type="button" aria-pressed={shown === "bg"} onClick={() => setShown("bg")}>
            БГ
          </button>
          <button type="button" aria-pressed={shown === "en"} onClick={() => setShown("en")}>
            EN
          </button>
        </div>
      </div>
      {children(reader(shown), shown)}
    </aside>
  );
}

/** What was written, or a pale word for what will stand there. */
export function Written({ text, instead }: { text: string; instead: string }) {
  return text === "" ? <span className={styles.ghost}>{instead}</span> : text;
}
