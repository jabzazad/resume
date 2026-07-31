// Tiny procedural pixel-art pistol icon, same blocky style as the rider
// sprite/skyline — shown briefly during the quickdraw Easter egg so there's
// an actual gun, not just an abstract muzzle flash.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const outDir = path.join(root, "public", "assets");

const W = 14;
const H = 8;
const pixels = new Array(W * H).fill(null);
function set(x, y, color) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  pixels[y * W + x] = color;
}
function rect(x0, y0, x1, y1, color) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, color);
}

const STEEL = "#3a3d42";
const STEEL_DARK = "#1f2124";
const GRIP = "#57462e";

// Facing right: muzzle at the right edge (x=14, where the flash/bullet-trail
// are positioned), grip hangs down at the left (near the wrist/arm).
rect(4, 2, 14, 4, STEEL); // barrel, muzzle opening at x=14
rect(3, 1, 5, 3, STEEL_DARK); // hammer/rear sight nub
rect(1, 4, 4, 8, GRIP); // grip, angled down at the back

const buf = Buffer.alloc(W * H * 4);
for (let i = 0; i < pixels.length; i++) {
  const c = pixels[i];
  if (!c) continue;
  const o = i * 4;
  buf[o] = parseInt(c.slice(1, 3), 16);
  buf[o + 1] = parseInt(c.slice(3, 5), 16);
  buf[o + 2] = parseInt(c.slice(5, 7), 16);
  buf[o + 3] = 255;
}

const png = await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
await sharp(png)
  .resize(W * 8, H * 8, { kernel: "nearest" })
  .png()
  .toFile(path.join(outDir, "pistol.png"));

console.log("Pistol icon written to public/assets/pistol.png");
