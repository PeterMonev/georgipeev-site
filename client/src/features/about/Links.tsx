import type { Lang, ProfileLink } from "../../api/types";
import styles from "./About.module.css";

/**
 * What each service is called, and in which order it is shown.
 *
 * The server sends only "which service" and the address. The names live here
 * because they are presentation: a service renaming itself is a change to one
 * line of a page, not a deployment of the server and a migration of the rows.
 * A kind that is not in this table is still shown, under its own name, rather
 * than disappearing — the safer failure of the two.
 */
const SERVICES: Record<string, string> = {
  spotify: "Spotify",
  appleMusic: "Apple Music",
  youTube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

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
          {SERVICES[link.kind] ?? link.kind}
        </a>
      ))}
    </nav>
  );
}
