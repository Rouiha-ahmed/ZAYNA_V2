import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

import sharp from "sharp";

import { brand } from "../config/brand";

const projectPath = (publicPath: string) =>
  resolve(process.cwd(), publicPath.startsWith("/brand/") ? `public${publicPath}` : `app${publicPath}`);

test("central brand configuration exposes the Aslinaya identity", () => {
  assert.equal(brand.name, "Aslinaya");
  assert.equal(brand.uppercaseName, "ASLINAYA");
  assert.equal(brand.slug, "aslinaya");
  assert.match(brand.description, /Aslinaya/);
});

test("all configured logo and icon files exist", async () => {
  await Promise.all(
    [
      brand.logoPath,
      brand.logoWebpPath,
      brand.logoMarkPath,
      brand.faviconPath,
      brand.iconPath,
      brand.appleTouchIconPath,
      brand.socialImagePath,
    ].map((path) => access(projectPath(path)))
  );
});

test("the official PNG logo contains genuine transparency", async () => {
  const { data, info } = await sharp(projectPath(brand.logoPath))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let transparentPixels = 0;
  let opaquePixels = 0;
  for (let offset = 3; offset < data.length; offset += info.channels) {
    if (data[offset] === 0) transparentPixels += 1;
    if (data[offset] === 255) opaquePixels += 1;
  }

  assert.ok(transparentPixels > 0, "logo must contain fully transparent pixels");
  assert.ok(opaquePixels > 0, "logo must retain fully opaque artwork pixels");
});

