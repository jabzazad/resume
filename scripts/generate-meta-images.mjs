// Favicon PNG fallbacks + a landscape Open Graph share image.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const publicDir = path.join(root, "public");
const src = path.join(root, "self.png");

const favSvg = path.join(publicDir, "favicon.svg");
await sharp(favSvg).resize(32, 32).png().toFile(path.join(publicDir, "favicon-32.png"));
await sharp(favSvg).resize(180, 180).png().toFile(path.join(publicDir, "apple-touch-icon.png"));

// Landscape 1200x630 crop for LinkedIn/Twitter/Slack link previews.
await sharp(src)
  .resize(1200, 630, { fit: "cover", position: "top" })
  .jpeg({ quality: 82 })
  .toFile(path.join(publicDir, "assets", "og-image.jpg"));

console.log("Favicon + OG image written to public/");
