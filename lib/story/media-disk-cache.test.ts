// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  mkdtemp,
  readdir,
  rm,
  utimes,
  writeFile,
  mkdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

vi.mock("server-only", () => ({}));

import {
  mediaCacheKey,
  pruneMediaCache,
  readMediaCache,
  resetMediaCachePruneClockForTests,
  writeMediaCache,
} from "@/lib/story/media-disk-cache";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kakinotes-media-cache-unit-"));
  vi.stubEnv("MEDIA_CACHE_DIR", dir);
  resetMediaCachePruneClockForTests();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});

async function allFiles(): Promise<string[]> {
  const out: string[] = [];
  for (const shard of await readdir(dir)) {
    for (const name of await readdir(path.join(dir, shard))) out.push(name);
  }
  return out;
}

describe("media disk cache", () => {
  it("is off when MEDIA_CACHE_DIR is unset", async () => {
    vi.stubEnv("MEDIA_CACHE_DIR", "");
    const key = mediaCacheKey("file", "processed");
    await writeMediaCache(key, Buffer.from("x"));
    expect(await readMediaCache(key)).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });

  it("round-trips bytes and misses on an unknown key", async () => {
    const key = mediaCacheKey("file-1", "processed");
    await writeMediaCache(key, Buffer.from("photo"));
    expect(await readMediaCache(key)).toEqual(Buffer.from("photo"));
    expect(
      await readMediaCache(mediaCacheKey("file-2", "processed")),
    ).toBeNull();
  });

  it("gives each file and variant its own key, never a raw id in the path", () => {
    const a = mediaCacheKey("../../etc/passwd", "processed");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(mediaCacheKey("f", "processed")).not.toBe(
      mediaCacheKey("f", "card-640"),
    );
  });

  it("deletes the oldest entries once over MEDIA_CACHE_MAX_MB, and stale temp files", async () => {
    vi.stubEnv("MEDIA_CACHE_MAX_MB", String(1.5 / 1024)); // 1.5 KB
    const oldKey = mediaCacheKey("old", "processed");
    const newKey = mediaCacheKey("new", "processed");
    await writeMediaCache(oldKey, Buffer.alloc(1024));
    await writeMediaCache(newKey, Buffer.alloc(1024));
    const oldPath = path.join(dir, oldKey.slice(0, 2), `${oldKey}.bin`);
    const past = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await utimes(oldPath, past, past);
    const tempPath = path.join(dir, "ab", "leftover.tmp");
    await mkdir(path.dirname(tempPath), { recursive: true });
    await writeFile(tempPath, "half");
    await utimes(tempPath, past, past);

    await pruneMediaCache();

    expect(await readMediaCache(oldKey)).toBeNull();
    expect(await readMediaCache(newKey)).not.toBeNull();
    expect((await allFiles()).some((n) => n.endsWith(".tmp"))).toBe(false);
  });
});
