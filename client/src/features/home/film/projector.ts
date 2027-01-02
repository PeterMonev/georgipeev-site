import { clamp, lerp } from "../../../lib/motion";
import { createReel } from "./reel";
import { createScreen, type Box, type Motion } from "./screen";
import tall from "./tall.json";
import wide from "./wide.json";

/**
 * Shows the film of the turntable on a canvas.
 *
 * The pictures were path traced ahead of time by art/turntable.py, and how
 * things move from one to the next was worked out by art/motion.py; here it is
 * only decided what to show. Two strips: the loop, one turn of
 * the record, which plays by itself while the page is at the top, and the
 * ride, which the scroll plays.
 */
type Film = {
  edition: number;
  width: number;
  height: number;
  frames: number;
  loop: (Box & { frames: number }) | null;
  motion: Motion | null;
  label: number[][];
};

const FILMS: Record<Shape, Film> = { wide: wide as Film, tall: tall as Film };

export type Shape = "wide" | "tall";

/** Which of the two films was framed for a screen of this shape. */
export const shapeFor = (width: number, height: number): Shape => (width / height < 0.86 ? "tall" : "wide");

const address = (shape: Shape, strip: "ride" | "loop", index: number) =>
  `/art/film/${FILMS[shape].edition}/${shape}/${strip}-${String(index).padStart(3, "0")}.webp`;

/** The first picture, which stands in until the film is there, and instead of it. */
export const poster = (shape: Shape) => still(shape, 0);

/** One picture of the film on its own, for a place where nothing moves. */
export const still = (shape: Shape, index: number) => address(shape, "ride", index);

/** Where everything in the film goes from one picture to the next. */
const movement = (shape: Shape) => `/art/film/${FILMS[shape].edition}/${shape}/motion.webp?${FILMS[shape].motion?.version}`;

const TURNS_AT = 25; // pictures a second: one turn in 1.8 seconds is 33 1/3
const SPIN_UP = 2.4; // seconds a real platter takes to reach its speed
const SETTLE = 0.45; // seconds in which a film that was stopped comes to rest

/** null where the film could not be shown well. The poster is there instead. */
export function createProjector(canvas: HTMLCanvasElement, shape: Shape) {
  const film = FILMS[shape];
  const screen = createScreen(canvas, film.width, film.height, film.motion);
  if (screen === null) return null;

  const last = film.frames - 1;
  const cut = film.loop;
  const quit = new AbortController();

  const ride = createReel({
    address: (i) => address(shape, "ride", i),
    length: film.frames,
    keep: 6,
    hang: screen.hang,
    take: screen.take,
  });
  const loop = cut && createReel({
    address: (i) => address(shape, "loop", i),
    length: cut.frames,
    // All of it while it plays: it is a small cut, and it comes round again
    // every two seconds.
    keep: cut.frames,
    hang: screen.hang,
    take: screen.take,
    circular: true,
  });

  async function learn() {
    try {
      const response = await fetch(movement(shape), { signal: quit.signal });
      if (!response.ok) return;
      // Distances, not colours: nothing may be put right in them on the way.
      const map = await createImageBitmap(await response.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      if (!quit.signal.aborted) screen!.learn(map);
      map.close();
    } catch {
      // Without it the pictures follow each other, as they do in any film.
    }
  }

  let begun = false;
  let turned = 0; // where in the loop we are, in pictures
  let speed = 0;
  let asked = -1;
  let still = 0; // 0 while it is moved, 1 once it has come to rest
  let shown = "";

  return {
    film,

    load() {
      if (begun) return;
      begun = true;
      if (film.motion !== null) void learn();
      ride.load();
      loop?.load();
    },

    /** True once there is a picture to show in place of the poster. */
    isReady: () => ride.near(0) !== null,

    /**
     * Shows the film at a point between 0 and 1. elapsed is the time since the
     * last call, in seconds: it is what the record at the top turns by.
     *
     * Left alone, it comes to rest on the nearest real picture, never between
     * two: what is worked out is as good as the real thing while it moves, and
     * nobody should have to look at it for longer than that. So the point that
     * is really shown is given back.
     */
    show(at: number, elapsed: number): number {
      const wish = clamp(at) * last;
      still = wish === asked ? Math.min(1, still + elapsed / SETTLE) : Math.max(0, still - elapsed / 0.12);
      asked = wish;
      const point = lerp(wish, Math.round(wish), still * still * (3 - 2 * still));
      const first = Math.floor(point);
      const part = point - first;
      ride.wind(point);

      // The record plays by itself only at the very top, and only once every
      // picture of the turn is there: a loop with holes in it would limp.
      const alone = 1 - clamp((at - 0.004) / 0.035);
      if (at > 0.2) loop?.rest();
      else loop?.wind(0);

      // One picture in a frame, and the film before the loop.
      if (!ride.tend()) loop?.tend();

      const turning = alone > 0 && cut !== null && loop !== null && loop.isWhole();
      speed = turning ? Math.min(1, speed + elapsed / SPIN_UP) : 0;
      if (turning) {
        // Eased, because a platter is heavy.
        turned = (turned + elapsed * TURNS_AT * speed * speed * (3 - 2 * speed)) % cut.frames;
      }

      const before = ride.at(first);
      const after = part > 0.004 ? ride.at(first + 1) : null;
      const smooth = before !== null && after !== null && screen.knows();

      // Redrawing the same picture is work for nothing, sixty times a second.
      const turn = turning ? `${Math.floor(turned)} ${alone.toFixed(2)}` : "";
      const now = `${smooth ? point.toFixed(3) : `${Math.round(point)} ${ride.at(Math.round(point)) !== null}`} ${turn}`;
      if (now === shown) return point / last;

      if (smooth) {
        screen.between(first, before, after, part);
      } else {
        const picture = ride.near(point);
        if (picture === null) return point / last;
        screen.show(picture);
      }

      if (turning) {
        const picture = loop.at(Math.floor(turned));
        if (picture !== null) screen.lay(picture, cut, alone);
      }
      shown = now;
      return point / last;
    },

    /** The record's label at this point: its centre and radius, in frame heights. */
    label(at: number): { x: number; y: number; radius: number } {
      const point = clamp(at) * last;
      const a = film.label[Math.floor(point)];
      const b = film.label[Math.ceil(point)];
      const t = point - Math.floor(point);
      return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), radius: lerp(a[2], b[2], t) };
    },

    close() {
      quit.abort();
      ride.close();
      loop?.close();
      screen.close();
    },
  };
}
