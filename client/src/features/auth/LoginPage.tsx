import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ApiError } from "../../api/client";
import type { Lang } from "../../api/types";
import { FieldError } from "../../components/FieldError";
import { usePageTitle } from "../../lib/usePageTitle";
import f from "../../styles/adminForm.module.css";
import styles from "./Auth.module.css";
import { PasswordField } from "./PasswordField";
import { useAuth } from "./useAuth";

/** Where the gate turned somebody back from, if it did. Only ever our own pages. */
function cameFrom(state: unknown): string {
  if (typeof state !== "object" || state === null || !("from" in state)) return "/admin";
  return typeof state.from === "string" && state.from.startsWith("/admin") ? state.from : "/admin";
}

export function LoginPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, signIn } = useAuth();
  const navigate = useNavigate();
  const to = cameFrom(useLocation().state);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  usePageTitle(en ? "Sign in" : "Вход", lang);

  // Already signed in? There is nothing to do here.
  if (state.status === "signedIn") {
    return <Navigate to={to} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // The browser's default is to submit the form and reload the page. We are
    // handling it ourselves, so that default must be cancelled.
    event.preventDefault();

    setError(null);
    setIsSubmitting(true);

    try {
      await signIn(email.trim(), password);
      await navigate(to, { replace: true });
    } catch (caught: unknown) {
      // 401 is "wrong email or password" — one message for both, on purpose.
      // Anything else is a real failure and the user deserves to know.
      const status = caught instanceof ApiError ? caught.status : 0;
      setError(
        status === 401
          ? en
            ? "Wrong email or password. After five wrong tries the door stays locked for half an hour."
            : "Грешен имейл или парола. След пет грешни опита входът се заключва за половин час."
          : status === 429
            ? en
              ? "Too many tries from here. Wait ten minutes and try again."
              : "Твърде много опити оттук. Изчакай десет минути и опитай пак."
            : en
              ? "Could not sign in. Check the connection and try again."
              : "Входът не се получи. Провери връзката и опитай пак.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.login}>
      {/* The record from the front page, turning slowly behind the door. */}
      <div className={styles.record} aria-hidden="true">
        <img src="/art/sleeve-record.webp" alt="" width={1100} height={1100} />
        {/* Only the label is seen to turn: the light lies still in the grooves. */}
        <img className={styles.label} src="/art/sleeve-label.webp" alt="" width={550} height={550} />
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className={`${styles.card} glass`}>
        <header>
          <p className="kicker">{en ? "Backstage" : "Зад кулисите"}</p>
          <h1>{en ? "Come in, Georgi" : "Влизай, Георги"}</h1>
        </header>

        <div className={f.field}>
          <label htmlFor="email">{en ? "Email" : "Имейл"}</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            required
          />
        </div>

        <PasswordField
          lang={lang}
          label={en ? "Password" : "Парола"}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />

        <FieldError messages={error === null ? undefined : [error]} />

        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? (en ? "Opening…" : "Отваря се…") : en ? "Sign in" : "Вход"}
        </button>
      </form>
    </div>
  );
}
