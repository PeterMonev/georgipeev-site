import { useEffect, useRef } from "react";

/*
 * One observer for the whole site. A page can have a hundred things that
 * appear as they are reached, and a hundred observers would each be asked
 * about every scroll.
 */
let watcher: IntersectionObserver | undefined;

function watch(element: Element) {
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-seen", "");
        // Once is enough: something that left and came back is not news.
        watcher?.unobserve(entry.target);
      }
    },
    // A little inside the screen, so that the movement is not already over by
    // the time the eye gets there.
    { rootMargin: "0px 0px -9% 0px", threshold: 0.01 },
  );
  watcher.observe(element);
}

/**
 * Marks an element with data-seen the first time it is scrolled into view.
 *
 * What happens then is the stylesheet's business: see "appearing" in
 * global.css. The attribute is set on the element directly and not through
 * state, because React has nothing to draw differently -- and a list of fifty
 * rows should not render again because one of them was looked at.
 */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;

    watch(element);
    return () => watcher?.unobserve(element);
  }, []);

  return ref;
}
