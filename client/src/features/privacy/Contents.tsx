import { Link } from "react-router";
import styles from "./Contents.module.css";
import type { Section } from "../../lib/richText";
import { useCurrentSection } from "./useCurrentSection";

/** The headings, beside the text, with the one being read brighter. */
export function Contents({ sections, title }: { sections: Section[]; title: string }) {
  const current = useCurrentSection(sections);

  return (
    <nav className={styles.contents} aria-label={title}>
      <ol className={styles.list}>
        {sections.map((section) => (
          <li key={section.id}>
            <Link to={`#${section.id}`} aria-current={section.id === current ? "location" : undefined}>
              {section.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
