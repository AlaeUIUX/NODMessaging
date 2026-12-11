// Draws the nod mark as PNGs for the emails (mail apps show no SVG): the lockup and the micro mark,
// in ink and white, at 3x, from the paths in src/components/brand/NodMark.tsx. Run from the repo root:
//   node scripts/email-marks.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/package.json");
const sharp = require("sharp");
const src = fs.readFileSync("src/components/brand/NodMark.tsx", "utf8");
const PILL = "M42.5 0H83.5A42.5 42.5 0 0 1 83.5 85H42.5A42.5 42.5 0 0 1 42.5 0Z";
const dots = (r, gap) => [63 - gap, 63, 63 + gap].map((cx) => `M${cx - r} 42.5a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join("");
const WORD = src.match(/WORD_PATH = "([^"]+)"/)[1];
const MARK = PILL + dots(6.5, 24), MICRO = PILL + dots(10, 27);
const inks = { ink: "#1C1917", white: "#F5F5F4" };
const out = "public/emails";
for (const [name, fill] of Object.entries(inks)) {
  // Lockup: box x0 y-37 w399 h122, drawn 28px tall at 3x.
  const H = 84, W = Math.round((H * 399) / 122);
  const lockup = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 -37 399 122"><path fill="${fill}" fill-rule="evenodd" d="${MARK}"/><path fill="${fill}" d="${WORD}"/></svg>`;
  await sharp(Buffer.from(lockup)).png().toFile(`${out}/nod-lockup-${name}.png`);
  // Mark: 20px tall at 3x, the micro mark (below 24px).
  const mh = 60, mw = Math.round((mh * 126) / 85);
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="${mw}" height="${mh}" viewBox="0 0 126 85"><path fill="${fill}" fill-rule="evenodd" d="${MICRO}"/></svg>`;
  await sharp(Buffer.from(mark)).png().toFile(`${out}/nod-mark-${name}.png`);
  console.log(name, W, H, mw, mh);
}
