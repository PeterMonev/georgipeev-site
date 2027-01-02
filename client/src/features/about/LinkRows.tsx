import type { Lang, ProfileLink } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Arrow } from "../../components/Arrow";
import styles from "./LinkRows.module.css";
import { serviceName } from "./services";

/** Where else to hear him, each one a line of its own and as large as a title. */
export function LinkRows({ links, lang }: { links: ProfileLink[]; lang: Lang }) {
  const en = lang === "en";

  if (links.length === 0) return null;

  return (
    <nav className={styles.links} aria-labelledby="listen">
      <Reveal>
        <h2 id="listen" className="kicker">
          {en ? "Listen and follow" : "Слушай и следвай"}
        </h2>
      </Reveal>

      <ul className={styles.list}>
        {links.map((link, i) => (
          <Reveal key={link.kind} as="li" index={i}>
            <a
              href={link.url}
              className={styles.row}
              // These leave the site. target opens them beside it; rel is what
              // stops the opened page from reaching back through window.opener.
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className={styles.name}>{serviceName(link.kind)}</span>
              <Arrow className={styles.arrow} />
            </a>
          </Reveal>
        ))}
      </ul>
    </nav>
  );
}
