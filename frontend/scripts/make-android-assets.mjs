// Creates the Android app icons and splash screens from public/logo.svg.
// Run with: npm run android:assets   (after `npx cap add android`)
import sharp from "sharp";
import { readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const svg = root("public/logo.svg");
const res = root("android/app/src/main/res");
const RED = "#A8514A";
const OAT = "#F4EDE1";

const logo = (size) => sharp(svg, { density: 600 }).resize(size, size).png().toBuffer();

async function onBackground(width, height, background, logoSize) {
  return sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input: await logo(logoSize), gravity: "center" }])
    .png()
    .toBuffer();
}

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [name, scale] of Object.entries(densities)) {
  const dir = path.join(res, `mipmap-${name}`);
  const icon = Math.round(48 * scale);
  const fg = Math.round(108 * scale);

  // Older Android: the rounded-square logo as drawn.
  await sharp(await logo(icon)).toFile(path.join(dir, "ic_launcher.png"));

  // Round launchers: the logo cut into a circle.
  const circle = Buffer.from(`<svg width="${icon}" height="${icon}"><circle cx="${icon / 2}" cy="${icon / 2}" r="${icon / 2}"/></svg>`);
  await sharp(await onBackground(icon, icon, RED, icon))
    .composite([{ input: circle, blend: "dest-in" }])
    .toFile(path.join(dir, "ic_launcher_round.png"));

  // Android 8+ adaptive icon: the phone crops this into its own shape.
  // The logo's background is the same red, so it blends into the icon background.
  await sharp(await onBackground(fg, fg, RED, Math.round(fg * 0.68))).toFile(path.join(dir, "ic_launcher_foreground.png"));
}

await writeFile(
  path.join(res, "values/ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${RED}</color>\n</resources>\n`
);

// Splash screens: the logo centred on oat.
for (const dir of await readdir(res)) {
  if (!dir.startsWith("drawable")) continue;
  const file = path.join(res, dir, "splash.png");
  let meta;
  try {
    meta = await sharp(file).metadata();
  } catch {
    continue;
  }
  const size = Math.round(Math.min(meta.width, meta.height) * 0.32);
  await sharp(await onBackground(meta.width, meta.height, OAT, size)).toFile(file + ".tmp.png");
  await sharp(file + ".tmp.png").toFile(file);
  await (await import("node:fs/promises")).unlink(file + ".tmp.png");
}

console.log("Android icons and splash screens updated.");
