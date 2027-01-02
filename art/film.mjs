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
 */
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

  const data = path.join(root, "src", "features", "home", "film", `${shape}.json`);
  fs.mkdirSync(path.dirname(data), { recursive: true });
  fs.writeFileSync(data, `${JSON.stringify({ edition: EDITION, width, height, frames: ride.frames, loop, label: ride.label })}\n`);
  console.log(`${shape}: ${rides.length}/${ride.frames} + ${turns.length} pictures, ${(bytes / 1e6).toFixed(2)} MB`);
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
