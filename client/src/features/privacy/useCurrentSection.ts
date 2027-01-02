import { useEffect, useState } from "react";
import type { Section } from "../../lib/richText";

/** How far down the window the eye is taken to be. */
const EYE = 0.3;

/**
 * Which section is being read: the last one to have begun above the eye.
 *
 * At the very bottom it is the last one whatever the eye says. That section is
 * short, the page ends before it can climb so high, and the list beside it
 * would otherwise stop one line early for ever.
 */
export function useCurrentSection(sections: Section[]): string {
  const [current, setCurrent] = useState(sections[0].id);

  useEffect(() => {
    function look() {
      const page = document.documentElement;
      const atTheEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2;
      const line = atTheEnd ? window.innerHeight : window.innerHeight * EYE;

      const begun = sections.filter(({ id }) => {
        const element = document.getElementById(id);
        return element !== null && element.getBoundingClientRect().top <= line;
      });

      // Asking React for what it already has costs nothing: it draws again
      // only on the few scrolls that cross from one section into another.
      setCurrent((begun.at(-1) ?? sections[0]).id);
    }

    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);

    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [sections]);

  return current;
}
