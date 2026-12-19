import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";

import { deleteStoredAsset, saveOptimizedImage } from "../lib/admin-media";
import { findMediaFile, initializeMediaStorage, mediaContentType } from "../lib/media-storage";
import { serveMedia } from "../lib/serve-media";

test("media storage preserves existing assets and exposes new images through their original URLs", async (t) => {
  const temp = await mkdtemp(path.join(tmpdir(), "aslinaya-media-test-"));
  const previous = process.env.MEDIA_STORAGE_PATH;
  process.env.MEDIA_STORAGE_PATH = path.join(temp, "media");
  t.after(async () => {
    if (previous === undefined) delete process.env.MEDIA_STORAGE_PATH;
    else process.env.MEDIA_STORAGE_PATH = previous;
    await rm(temp, { recursive: true, force: true });
  });

  await initializeMediaStorage();
  const bundled = await serveMedia(["products", "product_1.png"]);
  assert.equal(bundled.status, 200);
  assert.equal(bundled.headers.get("content-type"), "image/png");
  assert.equal((await serveMedia(["products", "product_1.png"], true)).status, 200);

  const png = await sharp({ create: { width: 64, height: 32, channels: 3, background: "#123456" } }).png().toBuffer();
  const saved = await saveOptimizedImage(new File([new Uint8Array(png)], "sample.png", { type: "image/png" }), "products", "Sample");
  const original = saved.url.slice("/static-assets/".length).split("/");
  const thumbnail = saved.thumbnailUrl.slice("/static-assets/".length).split("/");

  const asset = await findMediaFile(original);
  assert.ok(asset);
  const originalBytes = await readFile(asset.file);
  assert.equal((await sharp(originalBytes).metadata()).format, "webp");
  assert.match(asset.cacheControl, /immutable/);
  assert.equal((await serveMedia(original)).status, 200);
  assert.equal((await serveMedia(thumbnail)).status, 200);

  // Reinitialization must not replace a file or its thumbnail.
  await initializeMediaStorage();
  assert.deepEqual(await readFile(asset.file), originalBytes);
  assert.equal((await serveMedia(thumbnail)).status, 200);

  await deleteStoredAsset(saved.url);
  assert.equal((await serveMedia(original)).status, 404);
  assert.equal((await serveMedia(thumbnail)).status, 404);
  await deleteStoredAsset("/static-assets/products/product_1.png");
  assert.equal((await serveMedia(["products", "product_1.png"])).status, 200);

  const outside = path.join(temp, "outside.png");
  await writeFile(outside, png);
  await symlink(outside, path.join(process.env.MEDIA_STORAGE_PATH, "products", "linked.png"));
  assert.equal((await serveMedia(["products", "linked.png"])).status, 404);
  for (const segments of [
    ["products", "..", "outside.png"],
    ["products", "../outside.png"],
    ["products", "..\\outside.png"],
    ["products", "%2e%2e%2foutside.png"],
    ["unknown", "outside.png"],
    ["products", "file.svg"],
  ]) {
    assert.equal(mediaContentType(segments), null);
    const response = await serveMedia(segments);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});
