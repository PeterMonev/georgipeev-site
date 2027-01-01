import { useId, type ReactNode } from "react";
import { FieldError } from "../../../components/FieldError";
import f from "../../../styles/adminForm.module.css";

/** One part of a form, with a name and, where it helps, a sentence about it. */
export function Section({ title, about, children }: { title: string; about?: ReactNode; children: ReactNode }) {
  return (
    <section className={f.section}>
      <header>
        <h2>{title}</h2>
        {about !== undefined && <p>{about}</p>}
      </header>
      <div className={f.fields}>{children}</div>
    </section>
  );
}

/**
 * A single line of text with its label above, and what is wrong or worth
 * knowing below. Both are tied to the input, so they are read out with it.
 */
export function TextField({
  label,
  value,
  onChange,
  messages,
  hint,
  prefix,
  type = "text",
  isOptional = false,
  optionalWord,
  ...input
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  messages?: string[] | undefined;
  hint?: ReactNode;
  /** What stands before the text and cannot be changed: "/concerts/". */
  prefix?: string;
  type?: "text" | "url" | "date" | "time" | "email" | "password";
  isOptional?: boolean;
  optionalWord?: string;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "numeric" | "url";
  min?: string;
  max?: string;
}) {
  const id = useId();
  const isInvalid = messages !== undefined && messages.length > 0;

  return (
    <div className={f.field}>
      <label htmlFor={id}>
        {label}
        {isOptional && <em>{optionalWord}</em>}
      </label>
      <div className={prefix === undefined ? undefined : f.prefixed}>
        {prefix !== undefined && <span aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={isInvalid}
          aria-describedby={`${id}-more`}
          {...input}
        />
      </div>
      <div id={`${id}-more`}>
        <FieldError messages={messages} />
        {!isInvalid && hint !== undefined && <small className={f.hint}>{hint}</small>}
      </div>
    </div>
  );
}
