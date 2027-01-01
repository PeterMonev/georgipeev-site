import type { ReactNode } from "react";
import type { Lang } from "../../../api/types";
import a from "../../../styles/admin.module.css";
import { Icon, type IconName } from "./Icon";

/**
 * The shape of what is coming, while it comes. Nothing for the first moment:
 * most answers arrive sooner, and a flash of grey is worse than a short wait.
 */
export function Skeleton({ lang, rows = 4, shape = "row" }: { lang: Lang; rows?: number; shape?: "row" | "tile" | "block" }) {
  return (
    <div className={`${a.skeleton} ${a[shape]}`} role="status">
      <span className={a.unseen}>{lang === "en" ? "Loading…" : "Зарежда се…"}</span>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} aria-hidden="true" />
      ))}
    </div>
  );
}

export function LoadError({ lang, onRetry }: { lang: Lang; onRetry: () => void }) {
  const en = lang === "en";

  return (
    <div className={a.empty} role="alert">
      <Icon name="warning" size={28} />
      <p>{en ? "This did not load." : "Не можа да се зареди."}</p>
      <button type="button" className="btn" onClick={onRetry}>
        {en ? "Try again" : "Опитай пак"}
      </button>
    </div>
  );
}

/** Nothing here — and what to do about it. */
export function Empty({
  icon,
  title,
  children,
  action,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={a.empty}>
      <Icon name={icon} size={30} />
      <h2>{title}</h2>
      {children !== undefined && <p>{children}</p>}
      {action}
    </div>
  );
}
