import { useState, type FormEvent } from "react";
import { changePassword } from "../../api/auth";
import { ApiError, type FieldErrors } from "../../api/client";
import { translateErrors } from "../../api/errorMessages";
import type { Lang } from "../../api/types";
import { FieldError } from "../../components/FieldError";
import { Thing } from "../../components/things/Thing";
import { usePageTitle } from "../../lib/usePageTitle";
import f from "../../styles/adminForm.module.css";
import { Section } from "../admin/ui/Field";
import { Icon } from "../admin/ui/Icon";
import { PageHead } from "../admin/ui/PageHead";
import { useNotify } from "../admin/ui/useAdmin";
import styles from "./Auth.module.css";
import { PasswordField } from "./PasswordField";

/** The server's own rules, shown while typing instead of after a refusal. */
const rules: { bg: string; en: string; isMet: (password: string) => boolean }[] = [
  { bg: "поне 12 знака", en: "at least 12 characters", isMet: (p) => p.length >= 12 },
  { bg: "малка латинска буква", en: "a small Latin letter", isMet: (p) => /[a-z]/.test(p) },
  { bg: "главна латинска буква", en: "a capital Latin letter", isMet: (p) => /[A-Z]/.test(p) },
  { bg: "цифра", en: "a digit", isMet: (p) => /[0-9]/.test(p) },
  {
    bg: "друг знак: ! ? . - или кирилица",
    en: "another sign: ! ? . - or a Cyrillic letter",
    isMet: (p) => /[^a-zA-Z0-9]/.test(p),
  },
];

export function ChangePasswordPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const notify = useNotify();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  usePageTitle(en ? "Password" : "Парола", lang);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // The one check the server cannot make: it never sees the confirmation.
    if (newPassword !== confirmation) {
      setErrors({ confirmation: [en ? "The two are not the same." : "Двете не са еднакви."] });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      notify.ok(en ? "The new password is in force." : "Новата парола вече важи.");
    } catch (caught: unknown) {
      // A 400 carries error codes per field. Anything else gets one generic
      // line under the form, keyed like a field so it renders the same way.
      setErrors(
        caught instanceof ApiError && caught.status === 400
          ? translateErrors(caught.errors, lang)
          : { form: [en ? "It was not changed. Try again." : "Не се смени. Опитай пак."] },
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section>
      <PageHead title={en ? "Password" : "Парола"} thing={<Thing name="key" sizes="340px" />} />

      <form onSubmit={(event) => void handleSubmit(event)} className={styles.change}>
        <Section
          title={en ? "A new password" : "Нова парола"}
          about={
            en
              ? "Three or four words that only you would put together are easier to remember than signs, and harder to guess."
              : "Три-четири думи, които само ти би събрал заедно, се помнят по-лесно от знаци и се отгатват по-трудно."
          }
        >
          <PasswordField
            lang={lang}
            label={en ? "The one you use now" : "Сегашната"}
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            messages={errors.currentPassword}
          />
          <div>
            <PasswordField
              lang={lang}
              label={en ? "The new one" : "Новата"}
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              messages={errors.newPassword}
            />
            <ul className={styles.rules}>
              {rules.map((rule) => (
                <li key={rule.bg} data-met={rule.isMet(newPassword)}>
                  <Icon name="check" size={15} />
                  {en ? rule.en : rule.bg}
                </li>
              ))}
            </ul>
          </div>
          <PasswordField
            lang={lang}
            label={en ? "The new one again" : "Новата още веднъж"}
            value={confirmation}
            onChange={setConfirmation}
            autoComplete="new-password"
            messages={errors.confirmation}
          />

          <FieldError messages={errors.form} />
          <div>
            <button type="submit" className="btn" disabled={isSubmitting}>
              {en ? "Change it" : "Смени я"}
            </button>
          </div>
          <p className={f.hint}>
            {en
              ? "On your other devices you will be asked to sign in again within half an hour."
              : "На другите ти устройства до половин час ще се иска нов вход."}
          </p>
        </Section>
      </form>
    </section>
  );
}
