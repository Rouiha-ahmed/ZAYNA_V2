import { readFile } from "node:fs/promises";
import { findMediaFile, mediaContentType } from "./media-storage";

export async function serveMedia(segments: string[], legacyFirst = false) {
  if (!mediaContentType(segments)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const asset = await findMediaFile(segments, legacyFirst);
    if (asset) {
      const body = await readFile(asset.file);
      return new Response(new Uint8Array(body), {
        headers: {
          "Content-Type": asset.contentType,
          "Content-Length": String(body.length),
          "Cache-Control": asset.cacheControl,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to read media asset.", (error as NodeJS.ErrnoException).code);
      return new Response(null, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  }

  return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}
