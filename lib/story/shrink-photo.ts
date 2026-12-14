import { MAX_PROCESSED_DIMENSION } from "@/lib/story/image-validation";

/**
 * Shrinks a photo on the phone before it uploads, so a batch sends far less
 * data (a few MB per iPhone photo becomes well under 1 MB) and finishes
 * sooner -- less radio time, less battery, and less chance iOS freezes the
 * page mid-batch when the phone locks.
 *
 * Nothing is lost: the server already caps every display derivative at
 * MAX_PROCESSED_DIMENSION on the long edge (lib/story/image-pipeline.ts), so
 * this only does that step earlier. It is a convenience, never a safety
 * step -- the server still validates, decodes, re-encodes and strips
 * metadata from whatever arrives, exactly as before.
 *
 * Best-effort by design: any browser that cannot decode the file (no
 * createImageBitmap, an unsupported HEIC, a canvas that refuses to encode)
 * or a result that is not actually smaller returns the ORIGINAL file, which
 * then uploads the way it always has.
 */

/** JPEG quality for the shrunk copy; the server re-encodes it anyway. */
const JPEG_QUALITY = 0.88;

/**
 * Files already at most this size and within MAX_PROCESSED_DIMENSION are
 * left alone: re-encoding them would cost work for little or no gain.
 */
const ALREADY_SMALL_BYTES = 1.5 * 1024 * 1024;

/** Long-edge size of the shrunk photo, never upscaled. */
export function shrunkDimensions(
  width: number,
  height: number,
  maxEdge = MAX_PROCESSED_DIMENSION,
): { width: number; height: number } {
  const longEdge = Math.max(width, height);
  if (longEdge <= maxEdge) return { width, height };
  const scale = maxEdge / longEdge;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function jpegName(name: string): string {
  const dot = name.lastIndexOf(".");
  return `${dot > 0 ? name.slice(0, dot) : name}.jpg`;
}

/** JPEG has no transparency: paint a transparent PNG onto white, not black. */
function paint(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  width: number,
  height: number,
) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
}

async function encodeJpeg(
  bitmap: ImageBitmap,
  width: number,
  height: number,
): Promise<Blob | null> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    paint(ctx, bitmap, width, height);
    return canvas.convertToBlob({ type: "image/jpeg", quality: JPEG_QUALITY });
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  paint(ctx, bitmap, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  // Free the canvas's backing store at once: iOS caps total canvas memory,
  // and a long batch would otherwise hold one per photo until GC.
  canvas.width = 0;
  canvas.height = 0;
  return blob;
}

/** A smaller JPEG copy of `file`, or `file` itself when that is not possible. */
export async function shrinkPhotoForUpload(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function") return file;
  let bitmap: ImageBitmap | null = null;
  try {
    // Applies the photo's EXIF orientation, so the copy is upright.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const target = shrunkDimensions(bitmap.width, bitmap.height);
    const needsResize =
      target.width !== bitmap.width || target.height !== bitmap.height;
    if (!needsResize && file.size <= ALREADY_SMALL_BYTES) return file;

    const blob = await encodeJpeg(bitmap, target.width, target.height);
    if (!blob || blob.size === 0 || blob.size >= file.size) return file;
    return new File([blob], jpegName(file.name), {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
