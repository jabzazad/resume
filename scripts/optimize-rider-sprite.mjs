// Resizes/compresses the rider illustration (rider-source.png) into the
// small HUD-sized assets actually shipped. The source is a much larger
// illustration (2688x1568, ~5.6MB) than anything the page displays at
// (132px CSS width) — ship a properly sized, properly formatted pair
// instead of the raw upload.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
// Gitignored (research_source/) — a real photo-derived illustration of the
// site owner, kept out of the public repo. Only the optimized output below
// (public/assets/) is committed.
const src = path.join(root, "research_source", "rider-source.png");
const outDir = path.join(root, "public", "assets");

// 440px covers the 132px CSS display width up to ~3.3x pixel density.
const WIDTH = 440;

const pipeline = sharp(src).resize({ width: WIDTH });
await pipeline.clone().png({ compressionLevel: 9, palette: true }).toFile(path.join(outDir, "rider-sprite.png"));
await pipeline.clone().webp({ quality: 88 }).toFile(path.join(outDir, "rider-sprite.webp"));

console.log("Rider sprite optimized -> public/assets/rider-sprite.{png,webp}");
