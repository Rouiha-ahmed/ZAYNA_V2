import { mkdir, realpath, stat } from "node:fs/promises";
import path from "node:path";

export const MEDIA_DIRECTORIES = ["brands", "products", "categories", "homepage", "banner"] as const;
export type MediaDirectory = (typeof MEDIA_DIRECTORIES)[number];

const contentTypes: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

const bundledRoot = () => path.join(process.cwd(), "public", "static-assets");
const legacyRoot = () => path.join(process.cwd(), "images");

export const mediaStorageRoot = () => {
  const configured = process.env.MEDIA_STORAGE_PATH?.trim();
  // The writable volume exists at runtime; it is not a build input.
  return configured ? path.resolve(/*turbopackIgnore: true*/ configured) : bundledRoot();
};

export function isMediaDirectory(value: string): value is MediaDirectory {
  return MEDIA_DIRECTORIES.some((directory) => directory === value);
}

export function mediaContentType(segments: string[]) {
  if (segments.length !== 2 && segments.length !== 3) return null;
  if (!isMediaDirectory(segments[0])) return null;
  if (segments.length === 3 && segments[1] !== "thumbs") return null;

  const name = segments[segments.length - 1];
  if (!name || name.startsWith(".") || /[\\/%]/u.test(name)) return null;
  if (Array.from(name).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  })) return null;

  const extension = path.extname(name).toLowerCase();
  return Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : null;
}

const isMissing = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === "ENOENT" ||
  (error as NodeJS.ErrnoException).code === "ENOTDIR";

async function resolveFile(root: string, segments: string[]) {
  try {
    const resolvedRoot = await realpath(root);
    const expected = path.join(resolvedRoot, ...segments);
    const resolved = await realpath(expected);

    // Reject symbolic links within the media tree, including links to other files.
    if (resolved !== expected || !(await stat(resolved)).isFile()) return null;
    return resolved;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function findMediaFile(segments: string[], legacyFirst = false) {
  const contentType = mediaContentType(segments);
  if (!contentType) return null;

  const roots = legacyFirst
    ? [legacyRoot(), mediaStorageRoot(), bundledRoot()]
    : [mediaStorageRoot(), bundledRoot(), legacyRoot()];

  for (const root of new Set(roots)) {
    const file = await resolveFile(root, segments);
    if (file) {
      const versioned = /-\d{10,}-[\da-f]{8}\.webp$/i.test(segments.at(-1) || "");
      return {
        file,
        contentType,
        cacheControl: versioned
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600, must-revalidate",
      };
    }
  }

  return null;
}

export async function findWritableMediaFile(segments: string[]) {
  if (!mediaContentType(segments)) return null;
  return resolveFile(mediaStorageRoot(), segments);
}

export async function ensureMediaDirectory(directory: MediaDirectory, thumbnail = false) {
  const root = mediaStorageRoot();
  await mkdir(root, { recursive: true });
  const resolvedRoot = await realpath(/*turbopackIgnore: true*/ root);
  const target = path.join(resolvedRoot, directory);
  await mkdir(target, { recursive: true });
  if (await realpath(target) !== target) throw new Error("Invalid media storage directory.");
  if (!thumbnail) return target;

  const thumbs = path.join(target, "thumbs");
  await mkdir(thumbs, { recursive: true });
  if (await realpath(thumbs) !== thumbs) throw new Error("Invalid media thumbnail directory.");
  return thumbs;
}

export async function initializeMediaStorage() {
  // A mounted volume and the bundled assets are independent. Existing files
  // are served from either location without copying or overwriting them.
  if (process.env.RAILWAY_PROJECT_ID) {
    const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
    if (!process.env.MEDIA_STORAGE_PATH || !mount) {
      throw new Error("Configure MEDIA_STORAGE_PATH and attach a Railway volume before starting.");
    }
    const relative = path.relative(path.resolve(mount), mediaStorageRoot());
    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw new Error("MEDIA_STORAGE_PATH must be located on the Railway volume.");
    }
  }

  for (const directory of MEDIA_DIRECTORIES) {
    await ensureMediaDirectory(directory, true);
  }
}
