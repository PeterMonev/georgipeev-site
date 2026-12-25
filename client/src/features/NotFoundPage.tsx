import { Link } from "react-router";
import type { Lang } from "../api/types";
import { usePageTitle } from "../lib/usePageTitle";

/**
 * The page for an address that is not a page.
 *
 * It used to be a heading on its own, which is a dead end: whoever followed
 * an old link was left with nothing to do and nowhere to go. The server
 * answers 404 for these addresses either way; this is what a person sees.
 */
export function NotFoundPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  usePageTitle(en ? "Page not found" : "Страницата я няма", lang);

  return (
    <section>
      <p className="kicker">404</p>
      <h1>{en ? "Page not found" : "Страницата я няма"}</h1>
      <p>
        {en
          ? "The address is wrong, or the page has moved since the link was made."
          : "Адресът е сгрешен или страницата се е преместила, откакто връзката е направена."}
      </p>
      <p>
        <Link to="/" className="btn">
          {en ? "To the home page" : "Към началото"}
        </Link>
      </p>
    </section>
  );
}
