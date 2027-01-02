import { useId, useState } from "react";
import type { Lang } from "../../api/types";
import { FieldError } from "../../components/FieldError";
import f from "../../styles/adminForm.module.css";
import styles from "./Auth.module.css";

/**
 * A password box that can be looked into. On a telephone most wrong passwords
 * are mistyped ones, and five of them lock the account for half an hour.
 */
export function PasswordField({
  lang,
  label,
  value,
  onChange,
  autoComplete,
  messages,
}: {
  lang: Lang;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  messages?: string[] | undefined;
}) {
  const en = lang === "en";
  const id = useId();
  const [isShown, setIsShown] = useState(false);

  return (
    <div className={f.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.password}>
        <input
          id={id}
          type={isShown ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          // Shown as text it must still not be corrected or learned.
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={messages !== undefined && messages.length > 0}
          aria-describedby={`${id}-more`}
          required
        />
        <button
          type="button"
          aria-pressed={isShown}
          aria-label={en ? "Show the password" : "Покажи паролата"}
          onClick={() => setIsShown(!isShown)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M2.8 12S6 6 12 6s9.2 6 9.2 6S18 18 12 18s-9.2-6-9.2-6Z" />
            <circle cx="12" cy="12" r="2.7" />
            <path d="M4 20 20 4" className={styles.slash} />
          </svg>
        </button>
      </div>
      <div id={`${id}-more`}>
        <FieldError messages={messages} />
      </div>
    </div>
  );
}
