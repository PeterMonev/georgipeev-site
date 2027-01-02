import type { Lang } from "../../../api/types";
import a from "../../../styles/admin.module.css";
import { Icon } from "./Icon";

export type Segment<K extends string> = { key: K; label: string; count?: number };

export function Segments<K extends string>({
  label,
  segments,
  shown,
  onShow,
}: {
  label: string;
  segments: Segment<K>[];
  shown: K;
  onShow: (key: K) => void;
}) {
  return (
    <div className={a.segments} role="group" aria-label={label}>
      {segments.map((segment) => (
        <button
          key={segment.key}
          type="button"
          aria-pressed={segment.key === shown}
          onClick={() => onShow(segment.key)}
        >
          {segment.label} {segment.count !== undefined && <span>{segment.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Search({ lang, value, onChange }: { lang: Lang; value: string; onChange: (value: string) => void }) {
  const en = lang === "en";

  return (
    <label className={a.search}>
      <Icon name="search" size={18} />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={en ? "Search" : "Търси"}
        aria-label={en ? "Search the list" : "Търси в списъка"}
      />
    </label>
  );
}
