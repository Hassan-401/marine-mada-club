// Builds every logo asset from the club's original crest (transparent PNG).
//   node scripts/brand-assets.mjs ["../LOGO transparent.png"]
import sharp from "sharp";
import { rmSync } from "node:fs";

const src = process.argv[2] ?? "../LOGO transparent.png";
const out = "public/brand";
const cream = { r: 239, g: 230, b: 214, alpha: 1 };
const maroon = { r: 74, g: 13, b: 24, alpha: 1 };

// trim the transparent margin so the crest fills its box
const trimmed = await sharp(src).trim({ threshold: 1 }).png().toBuffer();
const { width, height } = await sharp(trimmed).metadata();
console.log("crest", width, "x", height);
await sharp(trimmed).toFile(`${out}/crest-source.png`);

// site logo (height-based so the aspect ratio stays exact)
for (const h of [96, 192, 384]) {
  await sharp(trimmed).resize({ height: h }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${out}/crest-${h}.webp`);
}

// square icons: crest centred with breathing room
async function square(size, pad, background, file) {
  const inner = Math.round(size * (1 - pad * 2));
  const crest = await sharp(trimmed).resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: crest, gravity: "center" }])
    .png({ compressionLevel: 9, palette: true, quality: 92 })
    .toFile(file);
}
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
await square(192, 0.04, clear, `${out}/icon-192.png`);
await square(512, 0.04, clear, `${out}/icon-512.png`);
await square(512, 0.14, maroon, `${out}/icon-maskable-512.png`);
await square(96, 0.02, clear, `${out}/badge-96.png`);
await square(256, 0.04, clear, "src/app/icon.png");
await square(180, 0.1, cream, "src/app/apple-icon.png");
rmSync("src/app/icon.svg", { force: true });
rmSync(`${out}/crest-source.png`, { force: true });

rmSync(`${out}/marine-mada-logo-original.jpg`, { force: true });
console.log("ok");
