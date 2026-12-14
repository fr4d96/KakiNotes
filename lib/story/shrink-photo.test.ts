import { afterEach, describe, expect, it, vi } from "vitest";
import { shrinkPhotoForUpload, shrunkDimensions } from "./shrink-photo";

const MB = 1024 * 1024;

function photo(name: string, bytes: number, type = "image/heic") {
  return new File([new Uint8Array(bytes)], name, { type, lastModified: 42 });
}

/** A fake decode + canvas pipeline that encodes to `encodedBytes`. */
function stubPipeline(
  bitmapSize: { width: number; height: number },
  encodedBytes: number,
) {
  const drawn: Array<[number, number]> = [];
  const close = vi.fn();
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ ...bitmapSize, close })),
  );
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      constructor(
        public width: number,
        public height: number,
      ) {}
      getContext() {
        return {
          fillStyle: "",
          fillRect: vi.fn(),
          drawImage: (
            _b: unknown,
            _x: number,
            _y: number,
            w: number,
            h: number,
          ) => drawn.push([w, h]),
        };
      }
      async convertToBlob() {
        return new Blob([new Uint8Array(encodedBytes)], { type: "image/jpeg" });
      }
    },
  );
  return { drawn, close };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shrunkDimensions", () => {
  it("caps the long edge at 2000 and keeps the aspect ratio", () => {
    expect(shrunkDimensions(5712, 4284)).toEqual({ width: 2000, height: 1500 });
    expect(shrunkDimensions(3024, 4032)).toEqual({ width: 1500, height: 2000 });
  });

  it("never upscales", () => {
    expect(shrunkDimensions(1200, 800)).toEqual({ width: 1200, height: 800 });
  });
});

describe("shrinkPhotoForUpload", () => {
  it("returns the original where the browser cannot decode", async () => {
    vi.stubGlobal("createImageBitmap", undefined);
    const file = photo("IMG_0001.HEIC", 4 * MB);
    expect(await shrinkPhotoForUpload(file)).toBe(file);
  });

  it("returns the original when decoding fails", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        throw new Error("unsupported");
      }),
    );
    const file = photo("IMG_0001.HEIC", 4 * MB);
    expect(await shrinkPhotoForUpload(file)).toBe(file);
  });

  it("turns a big photo into a smaller 2000px JPEG", async () => {
    const { drawn, close } = stubPipeline(
      { width: 5712, height: 4284 },
      MB / 2,
    );
    const file = photo("IMG_0001.HEIC", 4 * MB);
    const result = await shrinkPhotoForUpload(file);
    expect(result).not.toBe(file);
    expect(result.name).toBe("IMG_0001.jpg");
    expect(result.type).toBe("image/jpeg");
    expect(result.size).toBe(MB / 2);
    expect(result.lastModified).toBe(42);
    expect(drawn).toEqual([[2000, 1500]]);
    expect(close).toHaveBeenCalled();
  });

  it("leaves an already-small photo alone", async () => {
    const { drawn } = stubPipeline({ width: 1600, height: 1200 }, MB / 4);
    const file = photo("small.jpg", MB, "image/jpeg");
    expect(await shrinkPhotoForUpload(file)).toBe(file);
    expect(drawn).toEqual([]);
  });

  it("keeps the original when the copy would not be smaller", async () => {
    stubPipeline({ width: 4000, height: 3000 }, 3 * MB);
    const file = photo("dense.jpg", 2 * MB, "image/jpeg");
    expect(await shrinkPhotoForUpload(file)).toBe(file);
  });
});
