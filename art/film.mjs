/*
 * Turns the pictures turntable.py made into what the home page loads.
 *
 *   npm install --no-save sharp      (once; the site itself never needs it)
 *   node art/film.mjs <folder turntable.py wrote to>
 *
 * Out come client/public/art/film/<edition>/<shape>/ride-000.webp and so on, and
 * client/src/features/home/film/<shape>.json, which tells the page how many
 * pictures there are and where the record's label is in each of them.
 *
 * The loop is stored as the record alone, cut out of the frame: nothing else
 * in it moves, and a third of the picture is a third of the download.
 *
 * With them goes motion.webp, if motion.py has been run: one small picture in
 * which colours are distances. For every two neighbours in the ride it has two
 * tiles side by side, where each part of the first goes and where each part of
 * the second came from, red across and green down, and the middle of the scale
 * is no movement at all. How far the ends of the scale are is in the JSON.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(path.join(process.cwd(), "package.json"));
const sharp = require("sharp");

const source = path.resolve(process.argv[2] ?? ".");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "client");

// A browser keeps these pictures for a year, so a new film needs new addresses.
// Raise this whenever the film changes, delete the folder of the old one, and
// change PageMetaResolver.cs, the one place that knows an address by heart.
// film.test.ts fails until all of that is done.
const EDITION = 1;

// Dark pictures show their compression in the gradients long before they show
// it in the detail, so the quality is higher than a photograph would need.
const QUALITY = { wide: 62, tall: 58 };

// A grade, as every film gets one. The violet lamps leave a cream label looking
// pink; this much less blue and it is paper again, with the lamps still violet.
const BALANCE = [1, 1.018, 0.93];

for (const shape of ["wide", "tall"]) {
  if (!fs.existsSync(path.join(source, `ride-${shape}`, "000.png"))) {
    console.log(`${shape}: not rendered yet`);
    continue;
  }

  const out = path.join(root, "public", "art", "film", String(EDITION), shape);
  fs.mkdirSync(out, { recursive: true });

  const ride = JSON.parse(fs.readFileSync(path.join(source, `ride-${shape}.json`), "utf8"));
  const { width, height } = await sharp(path.join(source, `ride-${shape}`, "000.png")).metadata();
  const webp = { quality: QUALITY[shape], effort: 6, smartSubsample: true };
  let bytes = 0;

  const rides = pictures(`ride-${shape}`);
  await inParallel(rides, async (file) => {
    const size = await write(sharp(path.join(source, `ride-${shape}`, file)).linear(BALANCE, [0, 0, 0]).webp(webp), path.join(out, `ride-${file.replace(".png", ".webp")}`));
    bytes += size;
  });

  let loop = null;
  const turns = pictures(`loop-${shape}`);
  if (turns.length > 0) {
    const { box } = JSON.parse(fs.readFileSync(path.join(source, `loop-${shape}.json`), "utf8"));
    const [left, top, right, bottom] = box;
    const cut = { left, top, width: right - left, height: bottom - top };
    loop = { frames: turns.length, ...cut };
    await inParallel(turns, async (file) => {
      const size = await write(
        sharp(path.join(source, `loop-${shape}`, file)).extract(cut).linear(BALANCE, [0, 0, 0]).webp(webp),
        path.join(out, `loop-${file.replace(".png", ".webp")}`),
      );
      bytes += size;
    });
  }

  const motion = await packMotion(shape, ride.frames, path.join(out, "motion.webp"));
  bytes += motion?.bytes ?? 0;

  const data = path.join(root, "src", "features", "home", "film", `${shape}.json`);
  fs.mkdirSync(path.dirname(data), { recursive: true });
  fs.writeFileSync(data, `${JSON.stringify({ edition: EDITION, width, height, frames: ride.frames, loop, motion: motion?.scale ?? null, label: ride.label })}\n`);
  console.log(`${shape}: ${rides.length}/${ride.frames} + ${turns.length} pictures, ${(bytes / 1e6).toFixed(2)} MB`);
}

async function packMotion(shape, frames, target) {
  const from = path.join(source, `motion-${shape}.bin`);
  if (!fs.existsSync(from)) return null;

  const [across, down] = shape === "wide" ? [128, 72] : [72, 128];
  const file = fs.readFileSync(from);
  const numbers = new Float32Array(file.buffer, file.byteOffset, file.length / 4);
  const knots = across * down;
  if (numbers.length !== frames * knots * 4) throw new Error(`${from} is of another film`);

  const columns = 8;
  const width = columns * 2 * across;
  const height = Math.ceil((frames - 1) / columns) * down;
  const pixels = Buffer.alloc(width * height * 3, 128);
  const reach = [];

  for (let pair = 0; pair < frames - 1; pair++) {
    const at = (tile, knot, axis) => numbers[((pair + tile) * knots + knot) * 4 + tile * 2 + axis];
    let most = 0.002;
    for (let knot = 0; knot < knots; knot++)
      for (const tile of [0, 1]) for (const axis of [0, 1]) most = Math.max(most, Math.abs(at(tile, knot, axis)));
    most = Math.min(most, 0.16);
    reach.push(Number(most.toFixed(5)));

    const left = (pair % columns) * 2 * across;
    const top = Math.floor(pair / columns) * down;
    for (const tile of [0, 1]) {
      for (let knot = 0; knot < knots; knot++) {
        const x = left + tile * across + (knot % across);
        const y = top + Math.floor(knot / across);
        for (const axis of [0, 1]) {
          const part = Math.max(-1, Math.min(1, at(tile, knot, axis) / most));
          pixels[(y * width + x) * 3 + axis] = 128 + Math.round(part * 127);
        }
      }
    }
  }

  const bytes = await write(sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ lossless: true, effort: 6 }), target);
  // Part of the address: a better map of the same film needs no new edition.
  const version = crypto.createHash("sha256").update(pixels).digest("hex").slice(0, 8);
  return { bytes, scale: { version, columns, across, down, width, height, reach } };
}

function pictures(folder) {
  const where = path.join(source, folder);
  return fs.existsSync(where) ? fs.readdirSync(where).filter((name) => /^\d+\.png$/.test(name)).sort() : [];
}

async function write(picture, target) {
  const { size } = await picture.toFile(target);
  return size;
}

async function inParallel(list, work, lanes = 6) {
  const queue = [...list];
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await work(next);
  }));
}
