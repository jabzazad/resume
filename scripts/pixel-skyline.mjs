// Procedurally paints an original, seamlessly-tileable 8-bit night skyline
// (varied building heights, per-building window grids, rooftop lights) —
// inspired by a reference screenshot's *style*, not copied from it.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const outDir = path.join(root, "public", "assets");

// Deterministic PRNG so re-runs are reproducible and tweakable.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.pixels = new Array(w * h).fill(null);
  }
  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.pixels[y * this.w + x] = color;
  }
  rect(x0, y0, x1, y1, color) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.set(x, y, color);
  }
  toRawBuffer() {
    const buf = Buffer.alloc(this.w * this.h * 4);
    for (let i = 0; i < this.pixels.length; i++) {
      const c = this.pixels[i];
      const o = i * 4;
      if (!c) continue;
      buf[o] = parseInt(c.slice(1, 3), 16);
      buf[o + 1] = parseInt(c.slice(3, 5), 16);
      buf[o + 2] = parseInt(c.slice(5, 7), 16);
      buf[o + 3] = 255;
    }
    return buf;
  }
}

function generateSkyline({ seed, W, H, minW, maxW, minH, maxH, colors, litProbability, amberRatio, antennaProbability, dim, windowColor }) {
  const rand = mulberry32(seed);
  const c = new Canvas(W, H);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  let x = 0;
  while (x < W) {
    let width = minW + Math.floor(rand() * (maxW - minW));
    if (x + width > W) width = W - x; // clamp so the tile edge stays seamless
    if (width < 2) {
      x = W;
      break;
    }
    const height = Math.min(H - 3, minH + Math.floor(rand() * (maxH - minH)));
    const color = pick(colors);
    const top = H - height;
    c.rect(x, top, x + width, H, color);

    // Window grid, aligned to this building's own bounds.
    const cols = Math.floor((width - 2) / 4);
    const rows = Math.floor((height - 3) / 5);
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (rand() >= litProbability) continue;
        const wx = x + 2 + col * 4;
        const wy = top + 2 + r * 5;
        const winColor = windowColor ?? (dim ? "#3a5570" : rand() < amberRatio ? "#e8b055" : "#5fd6c8");
        c.set(wx, wy, winColor);
        c.set(wx + 1, wy, winColor);
      }
    }

    // Occasional rooftop antenna light on taller buildings.
    if (!dim && height > (maxH - minH) * 0.6 && rand() < antennaProbability) {
      c.set(x + Math.floor(width / 2), top - 1, "#ff5b4d");
    }

    x += width;
  }
  return c;
}

const near = generateSkyline({
  seed: 20260731,
  W: 200,
  H: 90,
  minW: 12,
  maxW: 26,
  minH: 34,
  maxH: 82,
  colors: ["#0d1220", "#10182b", "#141d33", "#0a0e1a"],
  litProbability: 0.4,
  amberRatio: 0.22,
  antennaProbability: 0.35,
  dim: false,
});

const far = generateSkyline({
  seed: 7,
  W: 180,
  H: 60,
  minW: 10,
  maxW: 22,
  minH: 18,
  maxH: 50,
  colors: ["#182640", "#1c2c4a", "#152238"],
  litProbability: 0.22,
  amberRatio: 0.1,
  antennaProbability: 0,
  dim: true,
});

const nearDay = generateSkyline({
  seed: 20260731,
  W: 200,
  H: 90,
  minW: 12,
  maxW: 26,
  minH: 34,
  maxH: 82,
  colors: ["#9fb8cc", "#aec4d6", "#93aec4", "#b5c9da"],
  litProbability: 0.6,
  antennaProbability: 0,
  dim: false,
  // Uniform glass-pane color, not randomly "lit" (it's daytime) — but must
  // be clearly darker than every wall color above, or the windows vanish
  // (this was invisible at #8fa8bd against #c9d8e6-family walls — too
  // close in lightness, reported as "buildings with no windows at all").
  windowColor: "#33506b",
});

const farDay = generateSkyline({
  seed: 7,
  W: 180,
  H: 60,
  minW: 10,
  maxW: 22,
  minH: 18,
  maxH: 50,
  colors: ["#c3d6e4", "#cddfec", "#b8cee0"],
  litProbability: 0.4,
  antennaProbability: 0,
  dim: false,
  windowColor: "#5c7f98",
});

const SCALE = 6;
const tiles = [
  ["skyline-near", near],
  ["skyline-far", far],
  ["skyline-near-day", nearDay],
  ["skyline-far-day", farDay],
];
for (const [name, canvas] of tiles) {
  const png = await sharp(canvas.toRawBuffer(), { raw: { width: canvas.w, height: canvas.h, channels: 4 } })
    .png()
    .toBuffer();
  await sharp(png)
    .resize(canvas.w * SCALE, canvas.h * SCALE, { kernel: "nearest" })
    .png()
    .toFile(path.join(outDir, `${name}.png`));
}

console.log("Skyline tiles written to public/assets/skyline-{near,far}.png");
