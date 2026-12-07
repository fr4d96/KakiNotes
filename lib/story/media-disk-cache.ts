import "server-only";
import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

/**
 * A disk cache on the server for PUBLISHED, Drive-backed photo bytes served
 * by the /media proxy (app/media/[mediaId]/route.ts).
 *
 * Why: off Vercel there is no CDN in front of /media (and Cloudflare must
 * never cache it), so every view was a full Drive download (1.9-5s). With
 * this, only the first view of each photo after an install pays that.
 *
 * Why it is safe without any purge (Engineering Rules 12-14): the route runs
 * its authorization lookup BEFORE it ever reads this cache, and only reads it
 * for a row that lookup says is published. A photo that is unpublished,
 * archived or taken down may still sit on disk, but no request can reach it:
 * the lookup answers "no row" or "not published" first. Only the stripped
 * display derivative and card sizes are stored, never a raw original or the
 * full-quality copy (?full=1 never comes here).
 *
 * Keyed by Drive file id, which changes whenever a photo is replaced, so an
 * entry can never be served for different bytes than the database points at.
 *
 * Off when MEDIA_CACHE_DIR is unset (local dev, tests, Vercel). Every failure
 * here is logged and treated as a miss: the cache can make a request faster,
 * never make it fail.
 */

const DEFAULT_MAX_MB = 4096;
const PRUNE_EVERY_MS = 60 * 60 * 1000;
const ENTRY_SUFFIX = ".bin";

let lastPruneAt = 0;

function cacheDir(): string | null {
  const dir = process.env.MEDIA_CACHE_DIR?.trim();
  return dir ? dir : null;
}

function maxBytes(): number {
  const mb = Number(process.env.MEDIA_CACHE_MAX_MB);
  return (Number.isFinite(mb) && mb > 0 ? mb : DEFAULT_MAX_MB) * 1024 * 1024;
}

/**
 * The cache key for one stored variant of one Drive file, hashed so that no
 * value from the database ever becomes part of a file path as-is.
 */
export function mediaCacheKey(driveFileId: string, variant: string): string {
  return createHash("sha256")
    .update(`${driveFileId}\u0000${variant}`)
    .digest("hex");
}

function entryPath(dir: string, key: string): string {
  // Two-character fan-out keeps any one folder small.
  return path.join(dir, key.slice(0, 2), `${key}${ENTRY_SUFFIX}`);
}

/** The cached bytes, or null on a miss, when the cache is off, or on any error. */
export async function readMediaCache(key: string): Promise<Buffer | null> {
  const dir = cacheDir();
  if (!dir) return null;
  try {
    return await readFile(entryPath(dir, key));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Media disk cache read failed", {
        error: err instanceof Error ? err.message : err,
      });
    }
    return null;
  }
}

/**
 * Stores bytes under key. Written to a temporary file and renamed into place,
 * so a reader never sees half a file (a crash or a full disk mid-write leaves
 * only a stray temp file, which pruning removes).
 */
export async function writeMediaCache(
  key: string,
  bytes: Buffer,
): Promise<void> {
  const dir = cacheDir();
  if (!dir) return;
  const finalPath = entryPath(dir, key);
  const tempPath = `${finalPath}.${randomUUID()}.tmp`;
  try {
    await mkdir(path.dirname(finalPath), { recursive: true });
    await writeFile(tempPath, bytes);
    await rename(tempPath, finalPath);
  } catch (err) {
    console.error("Media disk cache write failed", {
      error: err instanceof Error ? err.message : err,
    });
    await unlink(tempPath).catch(() => {});
    return;
  }
  if (Date.now() - lastPruneAt > PRUNE_EVERY_MS) {
    lastPruneAt = Date.now();
    void pruneMediaCache().catch((err) => {
      console.error("Media disk cache prune failed", {
        error: err instanceof Error ? err.message : err,
      });
    });
  }
}

/**
 * Keeps the cache under MEDIA_CACHE_MAX_MB (default 4096) by deleting the
 * least recently written entries, and removes leftover temp files. Runs at
 * most once an hour, after a write. Exported for tests.
 */
export async function pruneMediaCache(): Promise<void> {
  const dir = cacheDir();
  if (!dir) return;
  const entries: { file: string; size: number; mtimeMs: number }[] = [];
  let total = 0;
  let shards: string[];
  try {
    shards = await readdir(dir);
  } catch {
    return;
  }
  for (const shard of shards) {
    const shardDir = path.join(dir, shard);
    let names: string[];
    try {
      names = await readdir(shardDir);
    } catch {
      continue;
    }
    for (const name of names) {
      const file = path.join(shardDir, name);
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) continue;
      if (name.endsWith(".tmp")) {
        // Older than an hour: a write that never finished.
        if (Date.now() - info.mtimeMs > PRUNE_EVERY_MS) {
          await unlink(file).catch(() => {});
        }
        continue;
      }
      if (!name.endsWith(ENTRY_SUFFIX)) continue;
      entries.push({ file, size: info.size, mtimeMs: info.mtimeMs });
      total += info.size;
    }
  }
  const limit = maxBytes();
  if (total <= limit) return;
  entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
  for (const entry of entries) {
    if (total <= limit) break;
    await unlink(entry.file).catch(() => {});
    total -= entry.size;
  }
}

/** Test hook: lets the next write prune again. */
export function resetMediaCachePruneClockForTests(): void {
  lastPruneAt = 0;
}
