// Creates the PNG app icons from public/logo.svg.
// Run with: npm run icons
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const svg = root("public/logo.svg");
const out = root("public/icons");
const RED = "#A8514A";

await mkdir(out, { recursive: true });

// Standard icons: the logo as drawn (rounded square).
for (const size of [192, 512]) {
  await sharp(svg, { density: 400 }).resize(size, size).png().toFile(`${out}/icon-${size}.png`);
}

// Full-square icon on red, for phones that apply their own shape.
// "Maskable" icons must keep the important part inside the middle 80%.
async function onRed(size, scale, file) {
  const inner = Math.round(size * scale);
  const logo = await sharp(svg, { density: 400 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: RED } })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(`${out}/${file}`);
}

// The cat's face and the moon already sit inside the safe middle area,
// so the logo can fill the square (its rounded corners blend into the red).
await onRed(512, 1, "maskable-512.png");
await onRed(180, 1, "apple-touch-icon.png"); // iPhone home screen (iOS rounds the corners itself)

console.log("Icons written to public/icons");
