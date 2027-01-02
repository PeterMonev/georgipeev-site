import type { ProfileLink } from "../../api/types";
import { serviceName } from "./services";

/** Where else to hear him, by name. How they are laid out is for whoever shows them. */
export function Links({ links, labelledBy, className }: { links: ProfileLink[]; labelledBy: string; className?: string }) {
  if (links.length === 0) return null;

  return (
    <nav aria-labelledby={labelledBy} className={className}>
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
