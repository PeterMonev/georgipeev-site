import { useEffect, type RefObject } from "react";
import { hasFinePointer, wantsCalm } from "../../lib/motion";

/** Degrees at the very edge. More and it is a card trick, not a thing held. */
const MOST = 4.5;

/**
 * Turns an element a little towards the pointer, as if it were held in a hand.
 *
 * It only says where the pointer is, in --tilt-x, --tilt-y and, for the light
 * that slides over the surface, --at-x. What moves because of it is decided in
 * the stylesheet.
 */
export function useTilt(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (element === null || !hasFinePointer() || wantsCalm()) return;

    function follow(event: PointerEvent) {
      const box = element!.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      element!.style.setProperty("--tilt-y", `${(x * 2 * MOST).toFixed(2)}deg`);
      element!.style.setProperty("--tilt-x", `${(-y * 2 * MOST).toFixed(2)}deg`);
      element!.style.setProperty("--at-x", x.toFixed(3));
    }

    function settle() {
      for (const name of ["--tilt-x", "--tilt-y", "--at-x"]) element!.style.removeProperty(name);
    }

    element.addEventListener("pointermove", follow);
    element.addEventListener("pointerleave", settle);
    return () => {
      element.removeEventListener("pointermove", follow);
      element.removeEventListener("pointerleave", settle);
    };
  }, [ref]);
}
