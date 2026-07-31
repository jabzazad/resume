// Generates responsive, compressed image assets from self.png.
// Run with: npm run optimize-images
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
// Source lives in research_source/ — gitignored, kept out of the public
// repo since it's a raw personal photo. Only the optimized public/assets
// output below is committed.
const src = path.join(root, "research_source", "self.png");
const outDir = path.join(root, "public", "assets");
mkdirSync(outDir, { recursive: true });

// --- Hero: full illustration, responsive widths, no upscaling beyond source (1024px) ---
const heroWidths = [480, 768, 1024];
for (const w of heroWidths) {
  const pipeline = sharp(src).resize({ width: w });
  await pipeline.clone().webp({ quality: 80 }).toFile(path.join(outDir, `hero-${w}.webp`));
  await pipeline.clone().avif({ quality: 55 }).toFile(path.join(outDir, `hero-${w}.avif`));
}
// Small PNG fallback for browsers without webp/avif support (rare, but no dead ends).
await sharp(src)
  .resize({ width: 768 })
  .png({ quality: 80, compressionLevel: 9, palette: true })
  .toFile(path.join(outDir, "hero-768.png"));

console.log("Hero image assets written to public/assets/");
console.log("(The in-game HUD avatar sprite is separate — see scripts/optimize-rider-sprite.mjs)");
