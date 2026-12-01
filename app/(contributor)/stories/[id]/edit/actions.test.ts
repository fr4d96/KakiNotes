import { describe, expect, it, vi, beforeEach } from "vitest";

// Follows upload-actions.test.ts's established pattern: mock every
// side-effecting dependency at the module boundary and test the ACTIONS'
// own decision logic as a pure unit, never against a live Supabase instance
// or real Drive calls.
//
// Review-driven rework: save_revision_draft / reorder_story_media /
// set_story_cover_media / detach_story_media are shared editor RPCs used by
// other in-flight branches against this dev database, and by the deployed
// app in production -- their signatures/return shapes must NEVER change.
// These tests assert exactly that: each underlying mutation wrapper
// (lib/story/mutations.ts) is called with the SAME arguments main uses, its
// return is used unchanged, and the only Drive-related work happens inside
// next/server's after() via a SEPARATE, new, cheap lookup
// (getDriveSyncGate) -- never by reading anything off the mutation's own
// return value.
vi.mock("server-only", () => ({}));

const mockGetCurrentUser = vi.fn();
vi.mock("@/lib/auth/get-current-user", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

// next/server's after() runs its callback asynchronously, outside the
// request lifecycle it's actually meant for in this test harness -- here
// it's captured so a test can assert whether it was scheduled at all (and
// run it manually to check what it does) without needing a real
// request/response cycle for it to fire against.
const afterCalls: Array<() => unknown> = [];
vi.mock("next/server", () => ({
  after: (cb: () => unknown) => {
    afterCalls.push(cb);
  },
}));

const mockGetDriveSyncGate = vi.fn();
const mockSyncStoryFolder = vi.fn();
const mockRenameStoryFolderIfExists = vi.fn();
vi.mock("@/lib/story/drive-folders", () => ({
  getDriveSyncGate: (...args: unknown[]) => mockGetDriveSyncGate(...args),
  syncStoryFolder: (...args: unknown[]) => mockSyncStoryFolder(...args),
  renameStoryFolderIfExists: (...args: unknown[]) =>
    mockRenameStoryFolderIfExists(...args),
}));

const mockSaveRevisionDraft = vi.fn();
const mockReorderStoryMedia = vi.fn();
const mockSetStoryCoverMedia = vi.fn();
const mockDetachStoryMedia = vi.fn();
const mockSetStoryCountry = vi.fn();
vi.mock("@/lib/story/mutations", () => ({
  saveRevisionDraft: (...args: unknown[]) => mockSaveRevisionDraft(...args),
  setRevisionLocations: vi.fn(),
  setRevisionTags: vi.fn(),
  setRevisionExpenses: vi.fn(),
  updateStoryMediaCaption: vi.fn(),
  reorderStoryMedia: (...args: unknown[]) => mockReorderStoryMedia(...args),
  setStoryCoverMedia: (...args: unknown[]) => mockSetStoryCoverMedia(...args),
  detachStoryMedia: (...args: unknown[]) => mockDetachStoryMedia(...args),
  cancelPendingStoryMediaUpload: vi.fn(),
  setStoryCountry: (...args: unknown[]) => mockSetStoryCountry(...args),
}));

const mockGetEditableStoryWithDraft = vi.fn();
vi.mock("@/lib/story/contributor-queries", () => ({
  getEditableStoryWithDraft: (...args: unknown[]) =>
    mockGetEditableStoryWithDraft(...args),
}));

import {
  saveContributorNoteAction,
  saveRevisionFieldsAction,
  reorderMediaAction,
  setCoverAction,
  detachMediaAction,
  setCountryAction,
} from "./actions";

const user = { id: "11111111-1111-4111-8111-111111111111" };
const revisionId = "22222222-2222-4222-8222-222222222222";
const storyId = "33333333-3333-4333-8333-333333333333";
const mediaId = "44444444-4444-4444-8444-444444444444";

const minimalRevisionInput = {
  title: "My Trip",
  contentJson: [{ type: "markdown" as const, text: "hello" }],
};

beforeEach(() => {
  afterCalls.length = 0;
  mockGetCurrentUser.mockReset();
  mockGetCurrentUser.mockResolvedValue(user);
  mockGetDriveSyncGate.mockReset();
  mockSyncStoryFolder.mockReset();
  mockRenameStoryFolderIfExists.mockReset();
  mockSaveRevisionDraft.mockReset();
  mockReorderStoryMedia.mockReset();
  mockSetStoryCoverMedia.mockReset();
  mockDetachStoryMedia.mockReset();
  mockSetStoryCountry.mockReset();
});

async function runScheduled() {
  // after() callbacks are async; run them all to completion.
  await Promise.all(afterCalls.map((cb) => cb()));
}

describe("saveRevisionFieldsAction -- shared RPC untouched, Drive hook via after()", () => {
  it("calls saveRevisionDraft with exactly main's arguments and uses its return unchanged", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);

    const result = await saveRevisionFieldsAction(
      revisionId,
      1,
      minimalRevisionInput,
      storyId,
    );

    expect(mockSaveRevisionDraft).toHaveBeenCalledWith(
      revisionId,
      1,
      minimalRevisionInput,
    );
    expect(result).toEqual({ ok: true, version: 7 });
  });

  it("schedules the gate lookup via after(), never inline", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);

    await saveRevisionFieldsAction(
      revisionId,
      1,
      minimalRevisionInput,
      storyId,
    );

    expect(afterCalls).toHaveLength(1);
    expect(mockGetDriveSyncGate).not.toHaveBeenCalled();
  });

  it("renames only when the gate says a folder already exists", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);
    mockGetDriveSyncGate.mockResolvedValue({
      hasDriveMedia: false,
      hasFolder: true,
    });

    await saveRevisionFieldsAction(
      revisionId,
      1,
      minimalRevisionInput,
      storyId,
    );
    await runScheduled();

    expect(mockGetDriveSyncGate).toHaveBeenCalledWith(storyId);
    expect(mockRenameStoryFolderIfExists).toHaveBeenCalledWith(
      user.id,
      storyId,
    );
  });

  it("never attempts a rename when the gate says no folder exists", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);
    mockGetDriveSyncGate.mockResolvedValue({
      hasDriveMedia: false,
      hasFolder: false,
    });

    await saveRevisionFieldsAction(
      revisionId,
      1,
      minimalRevisionInput,
      storyId,
    );
    await runScheduled();

    expect(mockRenameStoryFolderIfExists).not.toHaveBeenCalled();
  });

  it("never attempts a rename when the gate itself returns null (non-Drive story)", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);
    mockGetDriveSyncGate.mockResolvedValue(null);

    await saveRevisionFieldsAction(
      revisionId,
      1,
      minimalRevisionInput,
      storyId,
    );
    await runScheduled();

    expect(mockRenameStoryFolderIfExists).not.toHaveBeenCalled();
  });

  it("schedules nothing at all when no storyId is given", async () => {
    mockSaveRevisionDraft.mockResolvedValue(7);

    await saveRevisionFieldsAction(revisionId, 1, minimalRevisionInput);

    expect(afterCalls).toHaveLength(0);
  });
});

describe("reorderMediaAction / setCoverAction / detachMediaAction -- shared RPCs untouched, Drive sync via after()", () => {
  it("reorderMediaAction calls reorder_story_media with main's exact arguments", async () => {
    mockReorderStoryMedia.mockResolvedValue(undefined);

    const result = await reorderMediaAction(revisionId, 1, [mediaId], storyId);

    expect(mockReorderStoryMedia).toHaveBeenCalledWith(revisionId, 1, [
      mediaId,
    ]);
    expect(result).toEqual({ ok: true });
  });

  it("a non-Drive story (gate returns null) triggers the gate lookup but no sync", async () => {
    mockReorderStoryMedia.mockResolvedValue(undefined);
    mockGetDriveSyncGate.mockResolvedValue(null);

    await reorderMediaAction(revisionId, 1, [mediaId], storyId);
    await runScheduled();

    expect(mockGetDriveSyncGate).toHaveBeenCalledWith(storyId);
    expect(mockSyncStoryFolder).not.toHaveBeenCalled();
  });

  it("a Drive story (gate says hasDriveMedia) triggers a best-effort sync", async () => {
    mockReorderStoryMedia.mockResolvedValue(undefined);
    mockGetDriveSyncGate.mockResolvedValue({
      hasDriveMedia: true,
      hasFolder: true,
    });

    await reorderMediaAction(revisionId, 1, [mediaId], storyId);
    await runScheduled();

    expect(mockSyncStoryFolder).toHaveBeenCalledWith(user.id, storyId);
  });

  it("setCoverAction: calls set_story_cover_media unchanged and only syncs when hasDriveMedia", async () => {
    mockSetStoryCoverMedia.mockResolvedValue(undefined);
    mockGetDriveSyncGate.mockResolvedValue({
      hasDriveMedia: false,
      hasFolder: true,
    });

    const result = await setCoverAction(revisionId, 1, mediaId, storyId);
    await runScheduled();

    expect(mockSetStoryCoverMedia).toHaveBeenCalledWith(revisionId, 1, mediaId);
    expect(result).toEqual({ ok: true });
    expect(mockSyncStoryFolder).not.toHaveBeenCalled();
  });

  it("detachMediaAction: calls detach_story_media unchanged and syncs when hasDriveMedia", async () => {
    mockDetachStoryMedia.mockResolvedValue(undefined);
    mockGetDriveSyncGate.mockResolvedValue({
      hasDriveMedia: true,
      hasFolder: true,
    });

    const result = await detachMediaAction(revisionId, 1, mediaId, storyId);
    await runScheduled();

    expect(mockDetachStoryMedia).toHaveBeenCalledWith(revisionId, 1, mediaId);
    expect(result).toEqual({ ok: true });
    expect(mockSyncStoryFolder).toHaveBeenCalledWith(user.id, storyId);
  });

  it("schedules nothing at all when no storyId is given, for any of the three actions", async () => {
    mockReorderStoryMedia.mockResolvedValue(undefined);
    mockSetStoryCoverMedia.mockResolvedValue(undefined);
    mockDetachStoryMedia.mockResolvedValue(undefined);

    await reorderMediaAction(revisionId, 1, [mediaId]);
    await setCoverAction(revisionId, 1, mediaId);
    await detachMediaAction(revisionId, 1, mediaId);

    expect(afterCalls).toHaveLength(0);
    expect(mockGetDriveSyncGate).not.toHaveBeenCalled();
  });
});

describe("setCountryAction", () => {
  it("validates the country slug and calls set_story_country unchanged", async () => {
    mockSetStoryCountry.mockResolvedValue(undefined);

    const result = await setCountryAction(storyId, "china");

    expect(mockSetStoryCountry).toHaveBeenCalledWith(storyId, "china");
    expect(result).toEqual({ ok: true });
  });

  it("rejects an unknown country slug before ever calling the RPC wrapper", async () => {
    const result = await setCountryAction(storyId, "australia");

    expect(result.ok).toBe(false);
    expect(mockSetStoryCountry).not.toHaveBeenCalled();
  });

  it("rejects a malformed storyId before ever calling the RPC wrapper", async () => {
    const result = await setCountryAction("not-a-uuid", "china");

    expect(result.ok).toBe(false);
    expect(mockSetStoryCountry).not.toHaveBeenCalled();
  });

  it("surfaces the RPC's own refusal (e.g. published, or locked after publication)", async () => {
    mockSetStoryCountry.mockRejectedValue(
      new Error("Country can't be changed after a story is published"),
    );

    const result = await setCountryAction(storyId, "china");

    expect(result.ok).toBe(false);
  });

  it("requires a signed-in caller", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const result = await setCountryAction(storyId, "china");

    expect(result.ok).toBe(false);
    expect(mockSetStoryCountry).not.toHaveBeenCalled();
  });
});

describe("saveContributorNoteAction", () => {
  const draft = {
    revision_id: revisionId,
    version: 7,
    title: "My Trip",
    excerpt: "A sub-title",
    content_json: [{ type: "markdown", text: "hello" }],
    trip_start_date: null,
    trip_end_date: null,
    trip_year: 2025,
    total_expense_nzd_cents: 203000,
    contributor_note: "old",
  };

  beforeEach(() => {
    mockGetCurrentUser.mockReset();
    mockGetEditableStoryWithDraft.mockReset();
    mockSaveRevisionDraft.mockReset();
  });

  it("refuses a signed-out caller without touching the draft", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const result = await saveContributorNoteAction(storyId, "hi");
    expect(result.ok).toBe(false);
    expect(mockGetEditableStoryWithDraft).not.toHaveBeenCalled();
    expect(mockSaveRevisionDraft).not.toHaveBeenCalled();
  });

  it("re-reads the draft server-side and changes only the note", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockGetEditableStoryWithDraft.mockResolvedValue(draft);
    mockSaveRevisionDraft.mockResolvedValue(8);

    const result = await saveContributorNoteAction(storyId, "  new note  ");

    expect(result).toEqual({ ok: true, version: 8 });
    expect(mockGetEditableStoryWithDraft).toHaveBeenCalledWith(storyId);
    expect(mockSaveRevisionDraft).toHaveBeenCalledWith(
      revisionId,
      7,
      expect.objectContaining({
        title: "My Trip",
        excerpt: "A sub-title",
        tripYear: 2025,
        totalExpenseNzdCents: 203000,
        contributorNote: "new note",
      }),
    );
  });

  it("refuses a story the caller cannot edit", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockGetEditableStoryWithDraft.mockResolvedValue(null);
    const result = await saveContributorNoteAction(storyId, "hi");
    expect(result.ok).toBe(false);
    expect(mockSaveRevisionDraft).not.toHaveBeenCalled();
  });

  it("rejects a malformed story id", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    const result = await saveContributorNoteAction("not-a-uuid", "hi");
    expect(result.ok).toBe(false);
    expect(mockGetEditableStoryWithDraft).not.toHaveBeenCalled();
  });
});
