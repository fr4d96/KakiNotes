import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import {
  getAccessToken,
  ensureAppFolders,
  startResumableUploadSession,
  getFileMetadata,
  downloadFileBytes,
  uploadDerivativeFile,
  deleteFilePermanently,
} from "@/lib/drive/drive-client";
import {
  processFullResolutionBytesInMemory,
  processImageBytesInMemory,
} from "@/lib/story/image-pipeline";
import {
  MAX_UPLOAD_BYTES,
  MAX_HEIC_UPLOAD_BYTES,
} from "@/lib/story/image-validation";
import {
  ensureCardSizesFolder,
  ensureFullQualityFolder,
  ensureStoryFolder,
  syncStoryFolder,
  extensionForMimeType,
} from "@/lib/story/drive-folders";
import { resizeForCard } from "@/lib/story/card-photo-resize";
import { CARD_PHOTO_WIDTHS } from "@/lib/story/card-photo-size";
import { isStaleVersionConflict } from "@/lib/story/mutation-queue";

/**
 * The only module allowed to import lib/drive/drive-client.ts from outside
 * lib/drive/** itself (not enforced by an ESLint rule this round — see this
 * task's own eslint instructions, which only required drive-client.ts to be
 * importable from lib/drive/**, already true via the existing
 * no-restricted-imports allowlist — kept as a convention, matching
 * docs/google-drive-integration.md section 4's "drive-sync.ts / token-store.ts
 * pair" design). Does NOT import lib/supabase/admin.ts — DB writes for the
 * Drive path go through the normal session client calling the
 * SECURITY DEFINER RPCs from supabase/migrations/20261007063355_story_media_
 * drive_backend.sql, exactly like every other story mutation in
 * lib/story/mutations.ts.
 *
 * export const maxDuration = 60 (seconds): this repo has no maxDuration
 * configured anywhere else (checked next.config.ts and the repo root for a
 * vercel.json — neither sets one). 60s matches docs/google-drive-
 * integration.md section 4(c)/12 Decision Q10 exactly: within the default
 * limit on every current Vercel plan tier (no upgrade needed), and well
 * above what download + sharp pipeline + re-upload should normally take
 * for a file at MAX_HEIC_UPLOAD_BYTES. finalizeDriveMediaUpload is the one
 * function in this module that can run that long; a future caller (the
 * Server Action wrapping it, once Round B wires the editor UI) should
 * re-export this same constant rather than picking its own number.
 */
export const maxDuration = 60;

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("You must be signed in.");
  return user;
}

export type StoryMediaUploadMode = "supabase" | "google_drive";

/**
 * Round B: the ONE server-side decision of which backend a new upload for
 * this revision should use. The client (image-upload-manager.tsx) only
 * ever follows this — it has no way to assert its own mode, and this
 * function never trusts anything the caller sends beyond the revision id.
 * Defaults to "supabase" on ANY uncertainty (signed out, no such revision,
 * the RPC itself erroring) — never defaults to Drive.
 */
export async function getStoryMediaUploadMode(
  revisionId: string,
): Promise<StoryMediaUploadMode> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_story_media_upload_mode", {
      p_revision_id: revisionId,
    });
    if (error || data !== "google_drive") return "supabase";
    return "google_drive";
  } catch {
    return "supabase";
  }
}

export type BeginDriveMediaUploadResult = {
  mediaId: string;
  sessionUri: string;
};

export type DriveSourceMimeType =
  "image/jpeg" | "image/png" | "image/webp" | "image/heic";

/**
 * Reserves a google_drive-backed story_media slot via
 * begin_drive_media_upload(), which re-derives edit rights, the
 * self-submitted-owner gate and an active Drive connection on its own
 * (Rule 2/3), and enforces the 12-image cap under a lock. Opens nothing in
 * Drive: beginDriveMediaUpload adds the browser's resumable session on top,
 * and attachServerBytesAsDriveMedia needs no session at all.
 */
export async function reserveDriveMediaSlot(
  revisionId: string,
  sourceMimeType: DriveSourceMimeType,
): Promise<string> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("begin_drive_media_upload", {
    p_revision_id: revisionId,
    p_source_mime_type: sourceMimeType,
  });
  if (error) {
    // Keep the SQLSTATE (e.g. WHV21, the plan image limit) on the thrown
    // error so callers can map it (lib/plans/errors.ts) without parsing text.
    throw Object.assign(new Error(error.message), { code: error.code });
  }
  if (!data || data.length === 0) {
    throw new Error("Failed to reserve a Drive upload slot");
  }
  return data[0].media_id;
}

/**
 * Drive-mode sibling of beginStoryMediaUpload (lib/story/mutations.ts):
 * reserves the story_media row via begin_drive_media_upload() (which
 * independently re-derives edit rights AND an active Drive connection —
 * Rule 2/3, never trusts a client flag), then opens a Drive resumable
 * upload session in the contributor's own staging folder. Returns only the
 * session URI — never an access token — to the caller, which hands it to
 * the browser for the direct PUT (Option D, section 4 step 2-3).
 */
export async function beginDriveMediaUpload(
  revisionId: string,
  sourceMimeType: DriveSourceMimeType,
  sizeBytes: number,
): Promise<BeginDriveMediaUploadResult> {
  const user = await requireUser();
  const mediaId = await reserveDriveMediaSlot(revisionId, sourceMimeType);

  try {
    const accessToken = await getAccessToken(user.id);
    const { stagingFolderId } = await ensureAppFolders(user.id, accessToken);
    const { sessionUri } = await startResumableUploadSession(
      accessToken,
      stagingFolderId,
      mediaId,
      sourceMimeType,
      sizeBytes,
      user.id,
    );
    return { mediaId, sessionUri };
  } catch (error) {
    // The slot is reserved but no session exists, so nothing can ever
    // finalize it: give the slot back now rather than letting it count
    // toward the 12-photo limit. Best-effort -- never masks the real error.
    await releaseDriveReservation(mediaId);
    throw error;
  }
}

/**
 * Best-effort: deletes a still-pending Drive reservation via
 * cancel_pending_story_media_upload (which re-checks edit rights and
 * refuses anything past pending_upload). A failure is logged, never thrown.
 */
export async function releaseDriveReservation(mediaId: string): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("cancel_pending_story_media_upload", {
      p_media_id: mediaId,
    });
    if (error) throw error;
  } catch (error) {
    console.error("Failed to release a Drive upload reservation", {
      mediaId,
      error,
    });
  }
}

/** authorize_drive_media_finalize_v2's message for a row past pending_upload. */
const ALREADY_FINALIZED_PATTERN = /is not a pending Drive upload reservation/i;

export class DriveFinalizeRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DriveFinalizeRejectedError";
  }
}

function maxBytesFor(mimeType: string): number {
  return mimeType === "image/heic" || mimeType === "image/heif"
    ? MAX_HEIC_UPLOAD_BYTES
    : MAX_UPLOAD_BYTES;
}

/**
 * Verifies, then finishes, a Drive-mode upload (section 4, step 4). Order,
 * exactly as the task requires:
 *
 *   1. Re-derive the user and check edit rights — authorize_drive_media_
 *      finalize() raises before this function touches Drive at all if the
 *      caller has no edit rights, or the reservation is not a pending,
 *      unexpired, google_drive-backend row.
 *   2. Fetch the Drive file's REAL metadata (never trust the browser's
 *      claimed driveFileId at face value — Rule 2) and reject unless
 *      appProperties.kakinotes_reservation matches this exact mediaId,
 *      appProperties.kakinotes_stage === 'raw', its parent is this
 *      contributor's staging folder, and its size is within the existing
 *      MAX_UPLOAD_BYTES/MAX_HEIC_UPLOAD_BYTES ceiling. A rejection here
 *      downloads and deletes NOTHING.
 *   3. Only once that passes: download, run the pipeline, upload the
 *      derivative as a new file, record it via finalize_drive_media_
 *      upload(), then permanently delete the raw staging file.
 *
 * If anything fails AFTER the derivative has been uploaded to Drive but
 * BEFORE finalize_drive_media_upload() has recorded it (round A review,
 * SMALL 4): nothing in the DB ends up pointing at that file, and the
 * slice-4 cleanup sweep (not built this round) only ever looks at the
 * STAGING subfolder, never the real app folder -- so an orphaned
 * derivative here would never be found by anything. This function makes a
 * best-effort files.delete() of that exact derivative before re-throwing;
 * a failed cleanup delete is logged, never thrown (it must not mask the
 * real error), and the original failure is always re-thrown either way so
 * the caller never sees this as a success.
 */
export async function finalizeDriveMediaUpload(
  mediaId: string,
  expectedVersion: number,
  driveFileId: string,
): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();

  // 1. Edit rights + reservation-state pre-check, before any Drive call.
  // authorize_drive_media_finalize_v2 is a NEW function (supabase/migrations/
  // 20261007190006_story_drive_folders.sql) -- not a DROP+CREATE reshape of
  // authorize_drive_media_finalize, which is left untouched -- so there is
  // no window where this migration's shape and this code's expectations can
  // disagree. It additionally returns the reservation's story_id, needed
  // below to write the derivative directly into the story's own Drive
  // folder instead of the bare app folder.
  const { data: storyId, error: authError } = await supabase.rpc(
    "authorize_drive_media_finalize_v2",
    { p_media_id: mediaId },
  );
  if (authError && ALREADY_FINALIZED_PATTERN.test(authError.message)) {
    // A retry of a finalize that already succeeded: the first call
    // recorded the photo and bumped the version, but its reply never
    // reached the browser (screen locked, network dropped), so the browser
    // sent it again. A google_drive reservation only ever leaves
    // pending_upload inside finalize_drive_media_upload, which attaches it
    // in the same transaction -- so "not pending" here means "done".
    // Treated as success, matching finalize_story_media_upload's own
    // "a repeat call is a safe no-op" contract, so the caller reads the
    // CURRENT version instead of keeping a stale one forever (which made
    // every later upload fail with "Stale version").
    return;
  }
  if (authError || !storyId) {
    throw new DriveFinalizeRejectedError(
      authError?.message ?? "not authorized",
    );
  }

  const accessToken = await getAccessToken(user.id);
  const { stagingFolderId } = await ensureAppFolders(user.id, accessToken);

  // 2. Verify the Drive file's real metadata — never the browser's claim.
  const metadata = await getFileMetadata(accessToken, driveFileId, user.id);
  const reservationMatches =
    metadata.appProperties.kakinotes_reservation === mediaId;
  const stageMatches = metadata.appProperties.kakinotes_stage === "raw";
  const parentMatches = metadata.parents.includes(stagingFolderId);
  const declaredMimeType =
    metadata.appProperties.kakinotes_declared_mime ?? "image/jpeg";
  const withinSizeLimit =
    metadata.size > 0 && metadata.size <= maxBytesFor(declaredMimeType);

  if (
    !reservationMatches ||
    !stageMatches ||
    !parentMatches ||
    !withinSizeLimit
  ) {
    throw new DriveFinalizeRejectedError(
      `Drive file ${driveFileId} failed verification for reservation ${mediaId} (reservation=${reservationMatches}, stage=${stageMatches}, parent=${parentMatches}, size=${withinSizeLimit})`,
    );
  }

  // 3. Download, then process, upload, record, delete raw — in that order.
  const rawBytes = await downloadFileBytes(accessToken, driveFileId, user.id);
  await processAndRecordDriveMedia({
    supabase,
    accessToken,
    userId: user.id,
    mediaId,
    storyId,
    expectedVersion,
    rawBytes,
    sourceFileSizeBytes: metadata.size,
    stagingFileId: driveFileId,
    syncFolder: true,
  });
}

/**
 * Server-held bytes -> a recorded google_drive photo, with no staging file
 * at all. For images the SERVER produced itself (PDF import's rendered
 * pages, lib/story/pdf-page-attachment.ts), where there is no browser
 * upload to verify: the bytes never leave server memory except as the
 * processed, metadata-stripped derivative (and the owner-only full-quality
 * copy), so Rule 14's transient raw staging file is skipped entirely.
 *
 * `mediaId` must come from reserveDriveMediaSlot(). Authorization is the
 * same authorize_drive_media_finalize_v2 pre-check finalizeDriveMediaUpload
 * uses (edit rights + a pending, unexpired google_drive reservation), and
 * finalize_drive_media_upload re-derives the self-submitted-owner gate
 * again when recording.
 *
 * `syncFolder: false` lets a caller attaching several photos in one request
 * schedule a single scheduleStoryFolderSync() at the end instead of one
 * overlapping renumber pass per photo.
 */
export async function attachServerBytesAsDriveMedia(
  mediaId: string,
  expectedVersion: number,
  rawBytes: Buffer,
  options: { syncFolder?: boolean } = {},
): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: storyId, error: authError } = await supabase.rpc(
    "authorize_drive_media_finalize_v2",
    { p_media_id: mediaId },
  );
  if (authError || !storyId) {
    throw new DriveFinalizeRejectedError(
      authError?.message ?? "not authorized",
    );
  }

  const accessToken = await getAccessToken(user.id);
  await processAndRecordDriveMedia({
    supabase,
    accessToken,
    userId: user.id,
    mediaId,
    storyId,
    expectedVersion,
    rawBytes,
    sourceFileSizeBytes: rawBytes.byteLength,
    stagingFileId: null,
    syncFolder: options.syncFolder ?? true,
  });
}

/**
 * Schedules one syncStoryFolder() pass after the response, for a caller
 * that attached photos with `syncFolder: false`.
 */
export async function scheduleStoryFolderSync(storyId: string): Promise<void> {
  const user = await requireUser();
  after(async () => {
    await syncStoryFolder(user.id, storyId);
  });
}

/**
 * Shared tail of both Drive upload paths: pipeline -> derivative into the
 * story's own folder -> finalize_drive_media_upload, then (after the
 * response) the full-quality copy, the staging-file delete when there is
 * one, and the folder sync when asked.
 */
async function processAndRecordDriveMedia(input: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  accessToken: string;
  userId: string;
  mediaId: string;
  storyId: string;
  expectedVersion: number;
  rawBytes: Buffer;
  sourceFileSizeBytes: number;
  stagingFileId: string | null;
  syncFolder: boolean;
}): Promise<void> {
  const {
    supabase,
    accessToken,
    mediaId,
    storyId,
    expectedVersion,
    rawBytes,
    stagingFileId,
  } = input;
  const user = { id: input.userId };
  const processed = await processImageBytesInMemory(rawBytes);

  // The derivative is written straight into the story's OWN Drive folder
  // (created, or renamed to match the current title, right here) — never
  // the bare app folder followed by a later move. ensureStoryFolder() is
  // NOT best-effort: a failure here must fail the upload, since there is
  // nowhere correct to put the derivative otherwise.
  const storyFolderId = await ensureStoryFolder(
    supabase,
    accessToken,
    user.id,
    storyId,
  );

  // Name it NN.ext at upload time (count of already-attached Drive media +
  // 1) instead of a content-hash name renamed later — this is what lets
  // finalize skip waiting on a full syncStoryFolder() pass below: the new
  // file already has its final name/location the moment it's uploaded.
  // Only an EXISTING file whose number is somehow wrong (a prior partial
  // sync) would still need fixing, which the deferred syncStoryFolder below
  // still catches, just without the user waiting on it.
  const { data: existingDriveMedia, error: listError } = await supabase.rpc(
    "list_story_drive_media_for_sync",
    { p_story_id: storyId },
  );
  if (listError) {
    throw new Error(
      `Failed to count existing Drive media for story ${storyId}: ${listError.message}`,
    );
  }
  const nextNumber = (existingDriveMedia?.length ?? 0) + 1;
  const derivativeName = `${String(nextNumber).padStart(2, "0")}.${extensionForMimeType(processed.processedMimeType)}`;

  const driveProcessedFileId = await uploadDerivativeFile(
    accessToken,
    storyFolderId,
    derivativeName,
    processed.bytes,
    processed.processedMimeType,
    user.id,
  );

  const recordAt = (version: number) =>
    supabase.rpc("finalize_drive_media_upload", {
      p_media_id: mediaId,
      p_expected_version: version,
      p_drive_processed_file_id: driveProcessedFileId,
      p_drive_folder_id: storyFolderId,
      p_source_mime_type: processed.sourceMimeType,
      p_source_width: processed.sourceWidth,
      p_source_height: processed.sourceHeight,
      p_source_file_size_bytes: input.sourceFileSizeBytes,
      p_processed_mime_type: processed.processedMimeType,
      p_processed_file_size_bytes: processed.bytes.byteLength,
      p_processed_width: processed.processedWidth,
      p_processed_height: processed.processedHeight,
      p_sha256: processed.sha256,
    });

  try {
    let { error: finalizeError } = await recordAt(expectedVersion);
    // A stale version is not a failed upload: the photo is processed and
    // already sits in Drive. Same reasoning as the Supabase path's retry in
    // upload-actions.ts: the version guard stops one writer overwriting
    // another's content, and this call overwrites nothing -- it inserts a
    // join row and bumps the version -- so recording it once more against
    // the current version cannot clobber a concurrent edit. Exactly one
    // retry, so a genuinely broken upload still fails.
    if (finalizeError && isStaleVersionConflict(finalizeError.message)) {
      const { data: currentVersion } = await supabase.rpc(
        "get_story_version_for_media",
        { p_media_id: mediaId },
      );
      if (
        typeof currentVersion === "number" &&
        currentVersion !== expectedVersion
      ) {
        ({ error: finalizeError } = await recordAt(currentVersion));
      }
    }
    if (finalizeError) {
      throw new Error(
        `finalize_drive_media_upload failed: ${finalizeError.message}`,
      );
    }
  } catch (err) {
    // SMALL 4 (round A review): recording failed, so nothing in the DB
    // points at this derivative — it would otherwise be an orphaned file
    // in the contributor's Kakinotes folder that the slice-4 sweep (which
    // only ever looks at the STAGING subfolder) can never find or clean
    // up. Best-effort delete it before re-throwing: log a delete failure
    // rather than letting it mask the real error, and still re-throw the
    // original failure either way so the caller never sees this as a
    // success.
    await deleteFilePermanently(
      accessToken,
      driveProcessedFileId,
      user.id,
    ).catch((deleteErr) => {
      console.error("Failed to clean up orphaned Drive derivative", {
        mediaId,
        driveProcessedFileId,
        error: deleteErr instanceof Error ? deleteErr.message : deleteErr,
      });
    });
    throw err instanceof Error
      ? err
      : new Error("finalize_drive_media_upload failed with a non-Error throw");
  }

  // From here on, the DB row is durably recorded and correct — everything
  // left is cleanup/polish the caller never needs to wait for. Deferred to
  // next/server's after() (confirmed to still carry the signed-in session:
  // Server Actions are Server Functions, and cookies()-based clients work
  // inside after() for those — see app/(contributor)/stories/[id]/edit/
  // actions.ts's own after() usage and its doc-citation comment), so the
  // response returns right after the line above instead of waiting on:
  //   - deleting the now-unneeded raw staging file (privacy-motivated, but
  //     a few hundred ms of extra lifetime for a file no reader can ever
  //     reach changes nothing observable), and
  //   - syncStoryFolder's full renumber pass, which with the new file
  //     already correctly named is now almost always a fast no-op.
  after(async () => {
    // Full-quality copy first, while the raw bytes are still in memory and
    // before the raw staging file is deleted. Best effort: a failure here is
    // logged and the photo simply has no full copy -- the upload itself has
    // already succeeded, and the raw file is deleted below either way.
    try {
      await writeFullQualityCopy({
        supabase,
        accessToken,
        userId: user.id,
        mediaId,
        storyFolderId,
        number: nextNumber,
        rawBytes,
      });
    } catch (err) {
      console.error("Full-quality copy failed (photo kept display-only)", {
        mediaId,
        error: err instanceof Error ? err.message : err,
      });
    }

    // Card sizes, from the PROCESSED (metadata-stripped) bytes only -- never
    // rawBytes. Best effort, like the full copy: without them the proxy just
    // resizes on demand, as before.
    try {
      await writeCardSizes({
        supabase,
        accessToken,
        userId: user.id,
        mediaId,
        storyFolderId,
        sourceDriveFileId: driveProcessedFileId,
        processedBytes: processed.bytes,
      });
    } catch (err) {
      console.error("Card sizes failed (the proxy will resize instead)", {
        mediaId,
        error: err instanceof Error ? err.message : err,
      });
    }

    if (stagingFileId) {
      await deleteFilePermanently(accessToken, stagingFileId, user.id).catch(
        (err) => {
          console.error("Failed to delete Drive staging file", {
            mediaId,
            driveFileId: stagingFileId,
            error: err instanceof Error ? err.message : err,
          });
        },
      );
    }
    if (input.syncFolder) {
      await syncStoryFolder(user.id, storyId);
    }
  });
}

/**
 * The full-quality copy of a just-uploaded Drive photo (owner decision
 * 2026-10-11): every pixel, metadata stripped, into the story folder's
 * "Full quality" subfolder as NN.ext to match the display copy's NN.ext.
 * Owner-only: recorded on the row, never served to anyone but the
 * contributor (get_drive_full_copy_for_owner). If recording fails, the file
 * just written is deleted so nothing in Drive is left unaccounted for.
 */
async function writeFullQualityCopy(input: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  accessToken: string;
  userId: string;
  mediaId: string;
  storyFolderId: string;
  number: number;
  rawBytes: Buffer;
}): Promise<void> {
  const full = await processFullResolutionBytesInMemory(input.rawBytes);
  const folderId = await ensureFullQualityFolder(
    input.accessToken,
    input.storyFolderId,
    input.userId,
  );
  const name = `${String(input.number).padStart(2, "0")}.${extensionForMimeType(full.mimeType)}`;
  const fileId = await uploadDerivativeFile(
    input.accessToken,
    folderId,
    name,
    full.bytes,
    full.mimeType,
    input.userId,
  );

  const { error } = await input.supabase.rpc("record_drive_media_full_copy", {
    p_media_id: input.mediaId,
    p_drive_full_file_id: fileId,
    p_drive_full_folder_id: folderId,
    p_full_mime_type: full.mimeType,
    p_full_width: full.width,
    p_full_height: full.height,
    p_full_file_size_bytes: full.bytes.byteLength,
  });
  if (error) {
    await deleteFilePermanently(input.accessToken, fileId, input.userId).catch(
      (deleteErr) => {
        console.error("Failed to delete an unrecorded full-quality copy", {
          mediaId: input.mediaId,
          fileId,
          error: deleteErr instanceof Error ? deleteErr.message : deleteErr,
        });
      },
    );
    throw new Error(`record_drive_media_full_copy failed: ${error.message}`);
  }
}

/**
 * The two stored card sizes of a just-uploaded Drive photo
 * (docs/photo-card-sizes-plan.md, Option B): 640 and 1080 wide, 4:3 WebP,
 * made by the same resizeForCard() the proxy uses for its on-demand
 * fallback, from the already-stripped display derivative. Files go in the
 * story folder's "Card sizes" subfolder as `<mediaId>-<width>.webp`. A size
 * that fails is skipped (logged); a size whose recording fails has its Drive
 * file deleted so nothing is left unaccounted for. Never throws for one
 * size's failure, so one bad width cannot cost the other.
 */
async function writeCardSizes(input: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  accessToken: string;
  userId: string;
  mediaId: string;
  storyFolderId: string;
  sourceDriveFileId: string;
  processedBytes: Buffer;
}): Promise<void> {
  const folderId = await ensureCardSizesFolder(
    input.accessToken,
    input.storyFolderId,
    input.userId,
  );
  for (const width of CARD_PHOTO_WIDTHS) {
    let fileId: string | null = null;
    try {
      const bytes = await resizeForCard(input.processedBytes, width);
      fileId = await uploadDerivativeFile(
        input.accessToken,
        folderId,
        `${input.mediaId}-${width}.webp`,
        bytes,
        "image/webp",
        input.userId,
      );
      const { error } = await input.supabase.rpc("record_drive_card_size", {
        p_media_id: input.mediaId,
        p_width: width,
        p_drive_file_id: fileId,
        p_source_drive_file_id: input.sourceDriveFileId,
        p_sha256: createHash("sha256").update(bytes).digest("hex"),
        p_file_size_bytes: bytes.byteLength,
      });
      if (error) {
        throw new Error(`record_drive_card_size failed: ${error.message}`);
      }
    } catch (err) {
      console.error("Card size failed", {
        mediaId: input.mediaId,
        width,
        error: err instanceof Error ? err.message : err,
      });
      if (fileId) {
        const orphan = fileId;
        await deleteFilePermanently(
          input.accessToken,
          orphan,
          input.userId,
        ).catch((deleteErr) => {
          console.error("Failed to delete an unrecorded card size", {
            mediaId: input.mediaId,
            fileId: orphan,
            error: deleteErr instanceof Error ? deleteErr.message : deleteErr,
          });
        });
      }
    }
  }
}
