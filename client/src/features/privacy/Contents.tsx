import type { Lang } from "../../api/types";
import styles from "./Contents.module.css";
import type { Section } from "./text";
import { useCurrentSection } from "./useCurrentSection";

/** The headings, beside the text, with the one being read brighter. */
export function Contents({ sections, lang }: { sections: Section[]; lang: Lang }) {
  const current = useCurrentSection(sections);

  return (
    <nav className={styles.contents} aria-label={lang === "en" ? "On this page" : "На тази страница"}>
      <ol className={styles.list}>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} aria-current={section.id === current ? "location" : undefined}>
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
