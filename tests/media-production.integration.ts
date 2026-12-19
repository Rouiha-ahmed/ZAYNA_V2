import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import sharp from "sharp";

import { saveOptimizedImage } from "../lib/admin-media";

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const port = address.port;
  server.close();
  await once(server, "close");
  return port;
}

async function stopServer(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  // npm launches Next.js as a subprocess; terminate the entire test process group.
  if (child.pid) process.kill(-child.pid, "SIGTERM");
  await exited;
}

test("production server serves an upload immediately and across restarts", { timeout: 120_000 }, async (t) => {
  const mediaRoot = await mkdtemp(path.join(tmpdir(), "aslinaya-production-media-"));
  const previous = process.env.MEDIA_STORAGE_PATH;
  process.env.MEDIA_STORAGE_PATH = mediaRoot;
  let child: ChildProcess | undefined;
  t.after(async () => {
    if (child) await stopServer(child);
    if (previous === undefined) delete process.env.MEDIA_STORAGE_PATH;
    else process.env.MEDIA_STORAGE_PATH = previous;
    await rm(mediaRoot, { recursive: true, force: true });
  });

  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;

  const start = async () => {
    let logs = "";
    child = spawn("npm", ["start", "--", "--hostname", "127.0.0.1", "--port", String(port)], {
      detached: true,
      env: {
        ...process.env,
        NODE_ENV: "production",
        MEDIA_STORAGE_PATH: mediaRoot,
        DATABASE_URL: "postgresql://unused:unused@127.0.0.1:1/unused",
        DATABASE_URL_POOLED: "",
        NEXT_TELEMETRY_DISABLED: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout?.on("data", (data) => { logs += String(data); });
    child.stderr?.on("data", (data) => { logs += String(data); });

    for (let attempt = 0; attempt < 120; attempt++) {
      if (child.exitCode !== null) assert.fail(`Production server exited:\n${logs}`);
      try {
        const response = await fetch(`${base}/static-assets/products/product_1.png`, { signal: AbortSignal.timeout(2000) });
        if (response.ok) {
          assert.equal(response.headers.get("content-type"), "image/png");
          return;
        }
      } catch {
        // The server may still be starting.
      }
      await delay(250);
    }
    assert.fail(`Production server did not serve bundled media:\n${logs}`);
  };

  await start();
  const png = await sharp({ create: { width: 128, height: 64, channels: 3, background: "#4169e1" } }).png().toBuffer();
  // Use the same helper as the authenticated admin upload actions.
  const saved = await saveOptimizedImage(new File([new Uint8Array(png)], "upload.png", { type: "image/png" }), "products", "production-test");

  const readImage = async (url: string) => {
    const response = await fetch(`${base}${url}`);
    assert.equal(response.status, 200, url);
    assert.equal(response.headers.get("content-type"), "image/webp");
    assert.match(response.headers.get("cache-control") || "", /immutable/);
    return Buffer.from(await response.arrayBuffer());
  };

  const original = await readImage(saved.url);
  const thumbnail = await readImage(saved.thumbnailUrl);
  const optimized = await fetch(`${base}/_next/image?url=${encodeURIComponent(saved.url)}&w=640&q=75`);
  assert.equal(optimized.status, 200);
  assert.match(optimized.headers.get("content-type") || "", /^image\//);
  assert.equal((await fetch(`${base}/api/assets/products/product_1.png`)).status, 200);
  assert.equal((await fetch(`${base}/api/media/products/product_1.png`)).status, 200);
  assert.equal((await fetch(`${base}/static-assets/products/nonexistent.webp`)).status, 404);
  assert.equal((await fetch(`${base}/robots.txt`)).status, 200);
  const sitemap = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(await sitemap.text(), /<urlset/);

  assert.ok(child);
  await stopServer(child);
  await start();
  assert.deepEqual(await readImage(saved.url), original);
  assert.deepEqual(await readImage(saved.thumbnailUrl), thumbnail);
});
