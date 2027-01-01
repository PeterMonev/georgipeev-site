/*
 * The small pictures that stand for the site somewhere else: on the home screen
 * of a phone, in a message with a link to it, and under the visitor's pointer.
 *
 *   npm install --no-save sharp
 *   node art/marks.mjs <folder turntable.py wrote to> [<picture vinyl.py wrote>]
 *
 * All of them are cut from finished renders, so the record on a phone's home
 * screen is the record in the film.
 */
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(path.join(process.cwd(), "package.json"));
const sharp = require("sharp");

const source = path.resolve(process.argv[2] ?? ".");
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "client", "public");

// The same grade as in film.mjs.
const frame = (number) => sharp(path.join(source, "ride-wide", `${number}.png`)).linear([1, 1.018, 0.93], [0, 0, 0]);

// The camera right above the record, and the label in the middle of a square.
const above = await frame("080").extract({ left: 420, top: 70, width: 760, height: 760 }).toBuffer();
for (const [name, size] of [["apple-touch-icon", 180], ["icon-192", 192], ["icon-512", 512]]) {
  await sharp(above)
    .resize(size, size, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.5 })
    .png({ palette: true, quality: 92, dither: 1, compressionLevel: 9 })
    .toFile(path.join(out, `${name}.png`));
}

// 1200 by 630 is the shape every messenger and social network crops to.
await frame("000")
  .extract({ left: 60, top: 40, width: 1524, height: 800 })
  .resize(1200, 630)
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(path.join(out, "art", "share.jpg"));

if (process.argv[3] !== undefined) {
  await sharp(path.resolve(process.argv[3])).resize(112, 112).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(out, "art", "vinyl-cursor.webp"));
}
