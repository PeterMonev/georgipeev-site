import { useId, type ReactNode } from "react";
import styles from "./Field.module.css";

/** What a field has to carry for its label, hint and error to belong to it. */
export type FieldProps = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/**
 * A label, and under it a box to write in. The label and whatever is wrong are tied to the field,
 * so that a screen reader says them when the field is reached, and not only
 * at the moment the error appears.
 */
export function Field({
  label,
  problem,
  hint,
  children,
}: {
  label: string;
  problem?: string[];
  hint?: string;
  children: (props: FieldProps) => ReactNode;
}) {
  const id = useId();
  const wrong = problem !== undefined && problem.length > 0;
  const described = [hint !== undefined && `${id}-hint`, wrong && `${id}-problem`].filter(Boolean).join(" ");

  return (
    <div className={styles.field} data-wrong={wrong || undefined}>
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": wrong || undefined, "aria-describedby": described || undefined })}
      {wrong && (
        <p id={`${id}-problem`} className={styles.problem}>
          {problem.join(" ")}
        </p>
      )}
      {hint !== undefined && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
