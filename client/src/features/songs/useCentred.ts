import { useEffect, useRef } from "react";
import { hasFinePointer } from "../../lib/motion";

/**
 * Marks an element with data-near while it is in the middle of the screen.
 *
 * A mouse shows what it is interested in by pointing. A thumb only scrolls,
 * so on a phone the middle of the screen stands in for the pointer. Written
 * on the element and not into state, for the reason given in useSeen.
 */
export function useCentred<T extends Element>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (element === null || hasFinePointer()) return;

    // The screen with everything cut away but a band across its middle.
    const watcher = new IntersectionObserver(
      ([entry]) => element.toggleAttribute("data-near", entry.isIntersecting),
      { rootMargin: "-38% 0px -44% 0px" },
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  return ref;
}
