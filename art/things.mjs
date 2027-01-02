/*
 * From what things.py rendered to what the site shows.
 *
 *   npm install --no-save sharp
 *   node art/things.mjs <folder things.py wrote to>
 *
 * The black floor is turned into transparency: what it gives back of the light
 * stays, and what is only dark lets the page through. So a thing stands on the
 * page itself and not in a black rectangle on it. Where the thing is, nothing
 * shows through, however dark it is there.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(path.join(process.cwd(), "package.json"));
const sharp = require("sharp");

const source = path.resolve(process.argv[2] ?? ".");
const client = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "client");
const out = path.join(client, "public", "art", "things");
mkdirSync(out, { recursive: true });

const raw = async (name) => sharp(path.join(source, `${name}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

async function write(name, data, { width, height }, sizes) {
  for (const [ending, wide] of sizes) {
    const made = await sharp(data, { raw: { width, height, channels: 4 } })
      .resize(Math.min(wide, width), null, { kernel: "lanczos3" })
      .webp({ quality: 80, alphaQuality: 80, effort: 6, smartSubsample: true })
      .toFile(path.join(out, `${name}${ending}.webp`));
    console.log(`${name}${ending}`, `${made.width}x${made.height}`, Math.round(made.size / 1024) + " KB");
  }
}

const shapes = {};

// On black lacquer, each in one light and then in the other.
for (const [name, ...lights] of [
  ["meters", "off", "on"],
  ["lens", "left", "right"],
  ["horn", "left", "right"],
  ["opera", "left", "right"],
  ["key", "left", "right"],
  ["quill", "left", "right"],
  ["flutes", "left"],
]) {
  const { data: shape, info } = await raw(`${name}-shape`);
  shapes[name] = [info.width, info.height];
  for (const [i, light] of lights.entries()) {
    const { data } = await raw(`${name}-${light}`);
    // The floor is taken from blurred copies, its colour from one more so than
    // its brightness: in the dark there is more noise than light, and the noise
    // would make the file four times as large.
    const blurred = (much) => sharp(path.join(source, `${name}-${light}.png`)).removeAlpha().blur(info.width / much).raw().toBuffer();
    const [calm, near] = await Promise.all([blurred(60), blurred(260)]);
    for (let y = 0; y < info.height; y++) {
      const down = smooth(y / (info.height * 0.1)) * smooth((info.height - 1 - y) / (info.height * 0.2));
      for (let x = 0; x < info.width; x++) {
        const at = (y * info.width + x) * 4;
        const across = smooth(x / (info.width * 0.1)) * smooth((info.width - 1 - x) / (info.width * 0.1));
        const from = (y * info.width + x) * 3;
        const bright = Math.max(0, Math.max(near[from], near[from + 1], near[from + 2]) - 3) / 252;
        const thing = shape[at + 3] / 255;
        // The light on the floor ends well before the picture does.
        const wide = smooth(Math.min(x, info.width - 1 - x) / (info.width * 0.24)) * smooth((info.height - 1 - y) / (info.height * 0.3));
        const seen = Math.max(thing, bright * wide);
        const most = Math.max(1, calm[from], calm[from + 1], calm[from + 2]);
        for (let c = 0; c < 3; c++) data[at + c] = data[at + c] * thing + ((calm[from + c] * 255) / most) * (1 - thing);
        data[at + 3] = Math.round(255 * seen * across * down);
      }
    }
    await write(`${name}-${i + 1}`, data, info, [["", 1040], ["-small", 520]]);
  }
}

// Seen from the front, with nothing behind it.
for (const [i, light] of ["off", "on"].entries()) {
  const { data, info } = await raw(`mirror-${light}`);
  shapes.mirror = [info.width, info.height];
  await write(`mirror-${i + 1}`, data, info, [["", 920]]);
}

// On paper, with their shadow. It has to be over before the picture is.
for (const name of ["fork", "picks", "baton", "pen"]) {
  const { data, info } = await raw(name);
  for (let at = 0; at < data.length; at += 4) {
    const x = (at / 4) % info.width;
    const y = Math.floor(at / 4 / info.width);
    const edge = Math.min(x, y, info.width - 1 - x, info.height - 1 - y) / info.width;
    data[at + 3] = Math.max(0, data[at + 3] - 7) * (255 / 248) * smooth(edge / 0.07);
  }
  await write(name, data, info, [["", 640]]);
}

const read = (name) => JSON.parse(readFileSync(path.join(source, `${name}.json`), "utf8"));
writeFileSync(
  path.join(client, "src", "components", "things", "things.json"),
  JSON.stringify({ shapes, meters: read("meters"), flutes: read("flutes"), mirror: read("mirror") }, null, 2) + "\n",
);
