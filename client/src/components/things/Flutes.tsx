import { useEffect, useRef } from "react";
import { wantsCalm } from "../../lib/motion";
import { Thing } from "./Thing";
import things from "./things.json";
import styles from "./Flutes.module.css";

const [WIDTH, HEIGHT] = things.shapes.flutes as [number, number];
/** Rising, in each of the two glasses. */
const MANY = 26;
/** Bubbles are small and slow: half of the frames of an ordinary screen are enough. */
const FRAME = 1000 / 30;

type Bubble = { x: number; y: number; size: number; speed: number; wave: number };

/** Two glasses, already poured. The glass is a photograph; the bubbles in it are alive. */
export function Flutes({ sizes, className }: { sizes: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sheet = canvas.current;
    const ink = sheet?.getContext("2d");
    if (!sheet || !ink || wantsCalm()) return;

    let width = 0;
    let height = 0;
    const scale = Math.min(2, window.devicePixelRatio);
    const glasses = things.flutes.map((glass) => ({
      middle: (glass.left[0]! + glass.right[0]!) / 2,
      half: ((glass.right[0]! - glass.left[0]!) / 2) * 0.9,
      bottom: glass.bottom[1]!,
      top: glass.top[1]!,
      bubbles: Array.from({ length: MANY }, () => born(Math.random())),
    }));

    const measure = new ResizeObserver(([entry]) => {
      width = entry!.contentRect.width;
      height = (width * HEIGHT) / WIDTH;
      sheet.width = Math.round(width * scale);
      sheet.height = Math.round(height * scale);
      ink.setTransform(scale, 0, 0, scale, 0, 0);
    });
    measure.observe(sheet);

    let asked = 0;
    let last = 0;

    function draw(time: number) {
      asked = requestAnimationFrame(draw);
      const passed = time - last;
      if (passed < FRAME - 2 || width === 0) return;
      last = time;
      // After a pause everything goes on from where it was, not from where it would be.
      const step = Math.min(passed, 100) / 1000;

      ink!.clearRect(0, 0, width, height);
      for (const glass of glasses) {
        glass.bubbles.forEach((bubble, i) => {
          bubble.y += bubble.speed * step * (0.55 + bubble.y * 0.75);
          bubble.wave += step * 3;
          if (bubble.y > 1) glass.bubbles[i] = born(0);

          // Narrow below, widest a little under the wine's edge.
          const room = glass.half * Math.min(1, 0.16 + Math.sin(Math.min(1, bubble.y * 1.18) * 1.5708) * 0.84);
          const x = (glass.middle + bubble.x * room + Math.sin(bubble.wave) * 0.0016) * width;
          const y = (glass.bottom + (glass.top - glass.bottom) * bubble.y) * height;
          const r = (bubble.size * (0.55 + bubble.y * 0.75) * width) / 420;
          const seen = Math.min(1, bubble.y * 6) * Math.min(1, (1 - bubble.y) * 14);

          // A bubble in wine is a small lens: a bright edge, and a light in it.
          ink!.globalAlpha = seen * 0.6;
          ink!.strokeStyle = "#ffe9bd";
          ink!.lineWidth = Math.max(0.5, r * 0.34);
          ink!.beginPath();
          ink!.arc(x, y, r, 0, 6.2832);
          ink!.stroke();
          ink!.globalAlpha = seen * 0.95;
          ink!.fillStyle = "#fffaf0";
          ink!.beginPath();
          ink!.arc(x - r * 0.3, y - r * 0.35, r * 0.36, 0, 6.2832);
          ink!.fill();
        });
      }
    }

    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(asked);
      if (entry!.isIntersecting) asked = requestAnimationFrame(draw);
    });
    watcher.observe(sheet);

    return () => {
      watcher.disconnect();
      measure.disconnect();
      cancelAnimationFrame(asked);
    };
  }, []);

  return (
    <Thing name="flutes" sizes={sizes} className={className}>
      <canvas ref={canvas} className={styles.bubbles} />
    </Thing>
  );
}

/** Most of them come up in a few threads, from the same scratch in the glass. */
function born(y: number): Bubble {
  const thread = Math.random() < 0.7 ? [-0.52, -0.1, 0.34, 0.66][Math.floor(Math.random() * 4)]! : Math.random() * 1.6 - 0.8;
  return { x: thread + (Math.random() - 0.5) * 0.05, y, size: 0.8 + Math.random() ** 2 * 1.3, speed: 0.13 + Math.random() * 0.12, wave: Math.random() * 6 };
}
