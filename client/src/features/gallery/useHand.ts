import { useEffect, useRef, type RefObject } from "react";
import { clamp } from "../../lib/motion";

/** How far a finger goes before it has decided on a direction, in pixels. */
const DECIDED = 8;
/** Pixels per millisecond: faster than this is a flick, however short. */
const FLICK = 0.45;

export type Hand = {
  /** The picture under the finger has moved this far. Both zero: let go. */
  onMove: (x: number, y: number) => void;
  /** Let go after going sideways far or fast enough. */
  onTurn: (step: 1 | -1) => void;
  /** Let go after going down far or fast enough. */
  onPutDown: () => void;
  /** Let go too early: everything back where it was. */
  onLetGo: () => void;
};

/**
 * Taking a picture with a finger, or with the mouse, and moving it.
 *
 * Sideways turns to the next one, down puts it back on the wall. The first
 * few pixels decide which of the two it is and it stays that way, because a
 * thumb travels in an arc and the picture should not. Two fingers are left to
 * the browser: a pinch is for looking closer. So is one finger on a page that
 * has been brought closer, where it is moving the page and not the picture.
 */
export function useHand(ref: RefObject<HTMLElement | null>, hand: Hand) {
  // The newest functions, without taking the listeners off and on again for
  // every picture.
  const latest = useRef(hand);
  useEffect(() => {
    latest.current = hand;
  });

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;

    let held: { id: number; x: number; y: number; at: number; axis: "x" | "y" | null } | null = null;
    let moved = false;

    const closer = () => (window.visualViewport?.scale ?? 1) > 1.05;

    function take(event: PointerEvent) {
      moved = false;
      if (!event.isPrimary) {
        // The second finger of a pinch: put everything down.
        if (held !== null) latest.current.onLetGo();
        held = null;
        return;
      }
      if (event.button !== 0 || closer() || (event.target as Element).closest("button")) return;
      held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, axis: null };
    }

    function move(event: PointerEvent) {
      if (held === null || event.pointerId !== held.id) return;
      const x = event.clientX - held.x;
      const y = event.clientY - held.y;

      if (held.axis === null) {
        if (Math.hypot(x, y) < DECIDED) return;
        held.axis = Math.abs(x) > Math.abs(y) ? "x" : "y";
        moved = true;
        element!.setPointerCapture(held.id);
      }
      // Upwards there is nowhere to go, and it should feel that way.
      if (held.axis === "x") latest.current.onMove(x, 0);
      else latest.current.onMove(0, y > 0 ? y : y * 0.18);
    }

    function release(event: PointerEvent) {
      if (held === null || event.pointerId !== held.id) return;
      const { axis, x: fromX, y: fromY, at } = held;
      held = null;
      if (axis === null) return;

      const time = Math.max(1, event.timeStamp - at);
      const gone = axis === "x" ? event.clientX - fromX : event.clientY - fromY;
      const fast = Math.abs(gone) / time > FLICK && Math.abs(gone) > 24;
      const far = Math.abs(gone) > clamp(element!.clientWidth * 0.2, 60, 180);

      if (event.type === "pointercancel" || !(fast || far)) latest.current.onLetGo();
      else if (axis === "x") latest.current.onTurn(gone < 0 ? 1 : -1);
      else if (gone > 0) latest.current.onPutDown();
      else latest.current.onLetGo();
    }

    // A drag ends with a click wherever it ends, and a click beside the
    // picture closes it. This one is not meant.
    function swallow(event: MouseEvent) {
      if (!moved) return;
      moved = false;
      event.stopPropagation();
    }

    element.addEventListener("pointerdown", take);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);
    element.addEventListener("click", swallow, true);
    return () => {
      element.removeEventListener("pointerdown", take);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", release);
      element.removeEventListener("pointercancel", release);
      element.removeEventListener("click", swallow, true);
    };
  }, [ref]);
}
