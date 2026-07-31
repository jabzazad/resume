// The uploaded rider-source.png has no real alpha transparency — whatever
// tool exported it baked its own "transparent" checkerboard preview into
// the actual RGB pixels (alpha=255 everywhere; confirmed by sampling raw
// pixel data). Flood-fill from the border, removing connected pixels that
// match either checkerboard gray — safer than a global phase/color
// threshold, which drifted out of phase near the edges on an image this
// large (non-integer ~57.4px tile size accumulating rounding error) and
// also risked punching holes in genuinely light-gray content (chrome
// highlights on the bike) that isn't actually part of the background.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

// One-off utility, kept in case a future source image has the same
// baked-in-checkerboard problem. Not part of the regular build pipeline —
// run manually, then move the output over the source once verified good.
const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const src = path.join(root, "research_source", "rider-source.png");
const out = path.join(root, "research_source", "rider-source-transparent.png");

const LIGHT = [245, 246, 246];
const DARK = [219, 219, 221];
const TOLERANCE = 16;

function isBackgroundColor(r, g, b) {
  const dl = Math.abs(r - LIGHT[0]) + Math.abs(g - LIGHT[1]) + Math.abs(b - LIGHT[2]);
  const dd = Math.abs(r - DARK[0]) + Math.abs(g - DARK[1]) + Math.abs(b - DARK[2]);
  return dl <= TOLERANCE * 3 || dd <= TOLERANCE * 3;
}

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

const visited = new Uint8Array(width * height);
const queue = new Int32Array(width * height);
let qHead = 0;
let qTail = 0;

function tryEnqueue(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const idx = y * width + x;
  if (visited[idx]) return;
  const i = idx * channels;
  if (!isBackgroundColor(data[i], data[i + 1], data[i + 2])) return;
  visited[idx] = 1;
  queue[qTail++] = idx;
}

// Seed from every border pixel — the whole margin around the character is
// checkerboard, confirmed by sampling all four corners earlier.
for (let x = 0; x < width; x++) {
  tryEnqueue(x, 0);
  tryEnqueue(x, height - 1);
}
for (let y = 0; y < height; y++) {
  tryEnqueue(0, y);
  tryEnqueue(width - 1, y);
}

while (qHead < qTail) {
  const idx = queue[qHead++];
  const x = idx % width;
  const y = (idx / width) | 0;
  data[idx * channels + 3] = 0; // transparent
  tryEnqueue(x + 1, y);
  tryEnqueue(x - 1, y);
  tryEnqueue(x, y + 1);
  tryEnqueue(x, y - 1);
}

await sharp(data, { raw: { width, height, channels } }).png().toFile(out);
console.log(`Checkerboard stripped -> ${out} (${qTail} / ${width * height} pixels made transparent, ${((qTail / (width * height)) * 100).toFixed(1)}%)`);
