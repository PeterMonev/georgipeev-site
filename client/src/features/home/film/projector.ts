import { clamp, lerp } from "../../../lib/motion";
import { createReel } from "./reel";
import tall from "./tall.json";
import wide from "./wide.json";

/**
 * Shows the film of the turntable on a canvas.
 *
 * The pictures were path traced ahead of time by art/turntable.py; nothing is
 * worked out here but which of them to show. Two strips: the loop, one turn of
 * the record, which plays by itself while the page is at the top, and the
 * ride, which the scroll plays.
 */
type Cut = { frames: number; left: number; top: number; width: number; height: number };
type Film = { edition: number; width: number; height: number; frames: number; loop: Cut | null; label: number[][] };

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

const TURNS_AT = 25; // pictures a second: one turn in 1.8 seconds is 33 1/3
const SPIN_UP = 2.4; // seconds a real platter takes to reach its speed

export function createProjector(canvas: HTMLCanvasElement, shape: Shape) {
  const film = FILMS[shape];
  const context = canvas.getContext("2d", { alpha: false });
  const last = film.frames - 1;
  const cut = film.loop;

  const ride = createReel({
    address: (i) => address(shape, "ride", i),
    length: film.frames,
    keep: 7,
  });
  const loop = cut && createReel({
    address: (i) => address(shape, "loop", i),
    length: cut.frames,
    // All of it while it plays: it is a small cut, and it comes round again
    // every two seconds.
    keep: cut.frames,
    circular: true,
  });

  let turned = 0; // where in the loop we are, in pictures
  let speed = 0;
  let shown = "";

  return {
    film,

    load() {
      ride.load();
      loop?.load();
    },

    /** True once there is a picture to show in place of the poster. */
    isReady: () => ride.at(0) !== null,

    /**
     * Shows the film at a point between 0 and 1. elapsed is the time since the
     * last call, in seconds: it is what the record at the top turns by.
     */
    show(at: number, elapsed: number) {
      if (context === null) return;

      const point = clamp(at) * last;
      ride.wind(point);

      // The record plays by itself only at the very top, and only once every
      // picture of the turn is there: a loop with holes in it would limp.
      const alone = 1 - clamp((at - 0.004) / 0.035);
      const turning = alone > 0 && cut !== null && loop !== null && loop.arrived() === cut.frames;
      speed = turning ? Math.min(1, speed + elapsed / SPIN_UP) : 0;
      if (turning) {
        // Eased, because a platter is heavy.
        turned = (turned + elapsed * TURNS_AT * speed * speed * (3 - 2 * speed)) % cut.frames;
      }

      // Redrawing the same picture is work for nothing, sixty times a second.
      const now = `${point.toFixed(2)} ${turning ? Math.floor(turned) : ""} ${alone.toFixed(2)} ${ride.has(Math.round(point))}`;
      if (now === shown) return;

      const before = ride.at(Math.floor(point));
      if (before === null) return;

      if (canvas.width !== film.width || canvas.height !== film.height) {
        canvas.width = film.width;
        canvas.height = film.height;
      }
      context.globalAlpha = 1;
      context.drawImage(before, 0, 0);

      // Between two pictures both are shown, each as strongly as it is near.
      // It reads as the blur a camera would have had.
      const next = Math.ceil(point);
      const mix = point - Math.floor(point);
      if (mix > 0.02 && ride.has(next)) {
        context.globalAlpha = mix;
        context.drawImage(ride.at(next)!, 0, 0);
      }

      if (turning && cut !== null) {
        const picture = loop.at(Math.floor(turned));
        if (picture !== null) {
          context.globalAlpha = alone;
          context.drawImage(picture, cut.left, cut.top);
        }
      }

      shown = now;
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
      ride.close();
      loop?.close();
    },
  };
}
