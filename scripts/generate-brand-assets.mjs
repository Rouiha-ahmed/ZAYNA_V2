import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import sharp from "sharp";

const sourcePath = process.argv[2];

if (!sourcePath) {
  throw new Error("Usage: node scripts/generate-brand-assets.mjs /path/to/source-logo.jpeg");
}

const projectRoot = resolve(import.meta.dirname, "..");
const brandDirectory = resolve(projectRoot, "public/brand");
const appDirectory = resolve(projectRoot, "app");
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

await mkdir(brandDirectory, { recursive: true });

const { data: rgb, info } = await sharp(resolve(sourcePath))
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const rgba = Buffer.alloc(info.width * info.height * 4);
// Dominant solid colors sampled from the supplied JPEG. Modelling edge pixels as
// a blend between these colors and white removes the JPEG matte without changing
// the logo artwork or leaving a white halo on dark surfaces.
const logoPalette = [
  [119, 192, 198],
  [52, 81, 137],
  [119, 119, 119],
  [204, 166, 104],
];

let minX = info.width;
let minY = info.height;
let maxX = -1;
let maxY = -1;
let markMinX = info.width;
let markMinY = info.height;
let markMaxX = -1;
let markMaxY = -1;

for (let y = 0; y < info.height; y += 1) {
  for (let x = 0; x < info.width; x += 1) {
    const sourceOffset = (y * info.width + x) * 3;
    const targetOffset = (y * info.width + x) * 4;
    const red = rgb[sourceOffset];
    const green = rgb[sourceOffset + 1];
    const blue = rgb[sourceOffset + 2];
    let bestPalette = logoPalette[0];
    let bestAlpha = 0;
    let bestError = Number.POSITIVE_INFINITY;

    for (const paletteColor of logoPalette) {
      const paletteDelta = paletteColor.map((channel) => 255 - channel);
      const observedDelta = [255 - red, 255 - green, 255 - blue];
      const denominator = paletteDelta.reduce((sum, channel) => sum + channel * channel, 0);
      const modeledAlpha = Math.max(
        0,
        Math.min(
          1,
          observedDelta.reduce(
            (sum, channel, index) => sum + channel * paletteDelta[index],
            0
          ) / denominator
        )
      );
      const error = [red, green, blue].reduce((sum, channel, index) => {
        const predicted = 255 - modeledAlpha * paletteDelta[index];
        return sum + (channel - predicted) ** 2;
      }, 0);

      if (error < bestError) {
        bestError = error;
        bestAlpha = modeledAlpha;
        bestPalette = paletteColor;
      }
    }

    const distanceFromWhite = Math.max(255 - red, 255 - green, 255 - blue);
    const normalizedAlpha =
      distanceFromWhite >= 75
        ? 1
        : Math.max(0, Math.min(1, (bestAlpha - 0.025) / 0.975));
    const alpha = Math.round(normalizedAlpha * 255);
    const outputColor = normalizedAlpha > 0.96 ? [red, green, blue] : bestPalette;

    rgba[targetOffset] = alpha === 0 ? 0 : outputColor[0];
    rgba[targetOffset + 1] = alpha === 0 ? 0 : outputColor[1];
    rgba[targetOffset + 2] = alpha === 0 ? 0 : outputColor[2];
    rgba[targetOffset + 3] = alpha;

    if (alpha > 8) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);

      // The emblem and sparkle occupy the left portion of the supplied artwork.
      if (x < 315) {
        markMinX = Math.min(markMinX, x);
        markMinY = Math.min(markMinY, y);
        markMaxX = Math.max(markMaxX, x);
        markMaxY = Math.max(markMaxY, y);
      }
    }
  }
}

if (maxX < minX || maxY < minY) {
  throw new Error("No non-background logo pixels were detected.");
}

const paddedBounds = (left, top, right, bottom, padding) => ({
  left: Math.max(0, left - padding),
  top: Math.max(0, top - padding),
  width: Math.min(info.width - Math.max(0, left - padding), right - left + 1 + padding * 2),
  height: Math.min(info.height - Math.max(0, top - padding), bottom - top + 1 + padding * 2),
});

const logoBounds = paddedBounds(minX, minY, maxX, maxY, 4);
const markBounds = paddedBounds(markMinX, markMinY, markMaxX, markMaxY, 6);
const source = sharp(rgba, {
  raw: { width: info.width, height: info.height, channels: 4 },
});

const logoPng = await source
  .clone()
  .extract(logoBounds)
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer();
const logoWebp = await sharp(logoPng)
  .webp({ lossless: true, effort: 6 })
  .toBuffer();
const markPng = await source
  .clone()
  .extract(markBounds)
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer();

const squareMark = async (size, inset) =>
  sharp(markPng)
    .resize(size - inset * 2, size - inset * 2, {
      fit: "contain",
      withoutEnlargement: false,
      background: transparent,
    })
    .extend({ top: inset, bottom: inset, left: inset, right: inset, background: transparent })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

const iconPng = await squareMark(512, 28);
const appleIconPng = await squareMark(180, 10);
const socialLogo = await sharp(logoPng)
  .resize(1000, 360, { fit: "inside", withoutEnlargement: false })
  .png()
  .toBuffer();
const socialMeta = await sharp(socialLogo).metadata();
const socialImage = await sharp({
  create: { width: 1200, height: 630, channels: 4, background: "#ffffff" },
})
  .composite([
    {
      input: socialLogo,
      left: Math.round((1200 - (socialMeta.width ?? 1000)) / 2),
      top: Math.round((630 - (socialMeta.height ?? 300)) / 2),
    },
  ])
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer();

const faviconSizes = [16, 32, 48, 64];
const faviconImages = await Promise.all(
  faviconSizes.map((size) => squareMark(size, Math.max(1, Math.round(size * 0.055))))
);
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(faviconImages.length, 4);
const icoDirectory = Buffer.alloc(faviconImages.length * 16);
let icoOffset = icoHeader.length + icoDirectory.length;

faviconImages.forEach((image, index) => {
  const size = faviconSizes[index];
  const entryOffset = index * 16;
  icoDirectory.writeUInt8(size === 256 ? 0 : size, entryOffset);
  icoDirectory.writeUInt8(size === 256 ? 0 : size, entryOffset + 1);
  icoDirectory.writeUInt8(0, entryOffset + 2);
  icoDirectory.writeUInt8(0, entryOffset + 3);
  icoDirectory.writeUInt16LE(1, entryOffset + 4);
  icoDirectory.writeUInt16LE(32, entryOffset + 6);
  icoDirectory.writeUInt32LE(image.length, entryOffset + 8);
  icoDirectory.writeUInt32LE(icoOffset, entryOffset + 12);
  icoOffset += image.length;
});

const outputs = [
  [resolve(brandDirectory, "aslinaya-logo.png"), logoPng],
  [resolve(brandDirectory, "aslinaya-logo.webp"), logoWebp],
  [resolve(brandDirectory, "aslinaya-mark.png"), markPng],
  [resolve(brandDirectory, "aslinaya-og.png"), socialImage],
  [resolve(appDirectory, "icon.png"), iconPng],
  [resolve(appDirectory, "apple-icon.png"), appleIconPng],
  [resolve(appDirectory, "favicon.ico"), Buffer.concat([icoHeader, icoDirectory, ...faviconImages])],
];

await Promise.all(outputs.map(([path, contents]) => writeFile(path, contents)));

for (const [path] of outputs) {
  const metadata = await sharp(path, { animated: true }).metadata().catch(() => null);
  console.log(`${path.replace(`${projectRoot}/`, "")} ${metadata ? `${metadata.width}x${metadata.height} ${metadata.format}` : "ICO"}`);
}
