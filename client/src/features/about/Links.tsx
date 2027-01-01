import type { Lang, ProfileLink } from "../../api/types";
import styles from "./Links.module.css";
import { serviceName } from "./services";

/** The links as a row of small buttons: what the footer shows on every page. */
export function Links({
  links,
  lang,
  label,
}: {
  links: ProfileLink[];
  lang: Lang;
  /** An accessible name for the group: there can be two of these on a page. */
  label?: string;
}) {
  const en = lang === "en";

  if (links.length === 0) return null;

  return (
    <nav
      className={styles.links}
      aria-label={label ?? (en ? "Listen and follow" : "Слушай и следвай")}
    >
      {links.map((link) => (
        <a
          key={link.kind}
          href={link.url}
          // These leave the site. target opens them beside it; rel is what
          // stops the opened page from reaching back through window.opener.
          target="_blank"
          rel="noopener noreferrer"
        >
          {serviceName(link.kind)}
        </a>
      ))}
    </nav>
  );
}
