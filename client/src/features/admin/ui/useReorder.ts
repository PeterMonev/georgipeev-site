import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

/** How close to the edge of the screen a held item makes the page move. */
const edge = 90;

const stepOf: Partial<Record<string, number>> = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };

const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Putting a list in order, by hand or by keyboard.
 *
 * Every item has a handle. Held and moved, it takes the item to whichever
 * place is nearest; only the handle does this, so on a phone the rest of the
 * list still scrolls. The arrow keys on the same handle move the item by one,
 * and so can any button through `step`.
 *
 * The list element must have exactly the items as its children, in order.
 * `show` puts an order on the screen; `save` is called once things have
 * settled, not once for every place passed on the way.
 */
export function useReorder<T extends { id: string }>({
  list,
  items,
  show,
  save,
}: {
  list: RefObject<HTMLElement | null>;
  items: T[];
  show: (items: T[]) => void;
  save: (items: T[]) => void;
}) {
  const [heldId, setHeldId] = useState<string | null>(null);

  // What the listeners below need to read at the moment something moves,
  // which is later than the render that attached them.
  const latest = useRef({ items, show, save });
  useEffect(() => {
    latest.current = { items, show, save };
  });

  const pending = useRef<number | undefined>(undefined);
  const refocus = useRef<string | null>(null);

  /** Five presses of an arrow are one change of mind and one request. */
  const settle = useCallback((next: T[], delay: number) => {
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => {
      pending.current = undefined;
      latest.current.save(next);
    }, delay);
  }, []);

  // Leaving the page within that half second must not lose the order.
  useEffect(
    () => () => {
      if (pending.current === undefined) return;
      window.clearTimeout(pending.current);
      latest.current.save(latest.current.items);
    },
    [],
  );

  const moveTo = useCallback((id: string, to: number): T[] | null => {
    const { items: now, show: put } = latest.current;
    const from = now.findIndex((item) => item.id === id);
    if (from === -1 || to < 0 || to >= now.length || from === to) return null;

    const next = [...now];
    next.splice(to, 0, ...next.splice(from, 1));
    latest.current = { ...latest.current, items: next };
    put(next);
    return next;
  }, []);

  const step = useCallback(
    (id: string, by: number) => {
      const from = latest.current.items.findIndex((item) => item.id === id);
      const next = moveTo(id, from + by);
      if (next === null) return;

      refocus.current = id;
      settle(next, 500);
    },
    [moveTo, settle],
  );

  function grab(event: ReactPointerEvent<HTMLElement>, id: string) {
    if (event.button !== 0 || list.current === null) return;

    // The places do not move while the items change them, so they are measured
    // once, from the top of the page and not of the screen: it may scroll.
    const places = [...list.current.children].map((child) => {
      const box = child.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 + window.scrollY };
    });

    const pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    let moved: T[] | null = null;
    let frame = 0;

    function follow() {
      const y = pointer.y + window.scrollY;
      let nearest = 0;
      let least = Infinity;
      places.forEach((place, index) => {
        const far = (place.x - pointer.x) ** 2 + (place.y - y) ** 2;
        if (far < least) {
          least = far;
          nearest = index;
        }
      });
      moved = moveTo(id, nearest) ?? moved;
    }

    function scroll() {
      const up = pointer.y - edge;
      const down = pointer.y - (window.innerHeight - edge);
      const by = up < 0 ? up : down > 0 ? down : 0;
      if (by !== 0) {
        window.scrollBy(0, by / 6);
        follow();
      }
      frame = window.requestAnimationFrame(scroll);
    }

    function move(next: PointerEvent) {
      if (next.pointerId !== pointer.id) return;
      pointer.x = next.clientX;
      pointer.y = next.clientY;
      follow();
    }

    function release(next: PointerEvent) {
      if (next.pointerId !== pointer.id) return;
      window.cancelAnimationFrame(frame);
      // On the window and not on the handle: an item that changes its place in
      // the page loses the pointer it had captured.
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      setHeldId(null);
      if (moved !== null) settle(moved, 0);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    frame = window.requestAnimationFrame(scroll);
    setHeldId(id);
  }

  function press(event: KeyboardEvent<HTMLElement>, id: string) {
    const by = stepOf[event.key];
    if (by === undefined) return;
    // The arrows would otherwise scroll the page as well.
    event.preventDefault();
    step(id, by);
  }

  // Items glide to their new places instead of jumping there. Where each one
  // stood the last time is kept, and the difference is played back to nothing.
  const stood = useRef(new Map<string, { x: number; y: number }>());
  const order = items.map((item) => item.id).join();

  useLayoutEffect(() => {
    const before = stood.current;
    const after = new Map<string, { x: number; y: number }>();

    [...(list.current?.children ?? [])].forEach((child, index) => {
      const id = latest.current.items[index]?.id;
      if (!(child instanceof HTMLElement) || id === undefined) return;

      // Offsets, which do not know about a move still being played.
      const place = { x: child.offsetLeft, y: child.offsetTop };
      const last = before.get(id);
      after.set(id, place);

      if (last === undefined || (last.x === place.x && last.y === place.y) || isStill()) return;
      child.animate(
        [{ translate: `${last.x - place.x}px ${last.y - place.y}px` }, { translate: "0 0" }],
        { duration: 280, easing: "cubic-bezier(0.22, 0.78, 0.2, 1)" },
      );
    });

    stood.current = after;

    // Moving an element in the page takes the focus away from what is in it,
    // and the next press of the arrow would go nowhere.
    if (refocus.current !== null) {
      list.current?.querySelector<HTMLElement>(`[data-grip="${refocus.current}"]`)?.focus({ preventScroll: true });
      refocus.current = null;
    }
  }, [order, list]);

  return {
    heldId,
    step,
    /** Everything a handle needs; the rest of it is the component's to draw. */
    grip: (id: string) => ({
      "data-grip": id,
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => grab(event, id),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => press(event, id),
    }),
  };
}
