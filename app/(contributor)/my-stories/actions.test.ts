import { describe, expect, it, vi, beforeEach } from "vitest";

// Follows app/(contributor)/actions.test.ts's established pattern: mock the
// side-effecting server dependencies at the module boundary and test the
// action's DECISION logic as a pure unit, rather than rendering a Server
// Action against a live Supabase instance.

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const mockGetCurrentUser = vi.fn();
vi.mock("@/lib/auth/get-current-user", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

const mockDeleteDraftStory = vi.fn();
const mockDiscardDraftRevision = vi.fn();
const mockRequestStoryTakedown = vi.fn();
const mockCancelStoryTakedownRequest = vi.fn();
vi.mock("@/lib/story/mutations", () => ({
  deleteDraftStory: (...args: unknown[]) => mockDeleteDraftStory(...args),
  discardDraftRevision: (...args: unknown[]) =>
    mockDiscardDraftRevision(...args),
  requestStoryTakedown: (...args: unknown[]) =>
    mockRequestStoryTakedown(...args),
  cancelStoryTakedownRequest: (...args: unknown[]) =>
    mockCancelStoryTakedownRequest(...args),
}));

const mockListMyStories = vi.fn();
vi.mock("@/lib/story/contributor-queries", () => ({
  listMyStories: () => mockListMyStories(),
}));

vi.mock("@/lib/log", () => ({ logAppEvent: vi.fn() }));

const user = { id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" };

import { revalidatePath } from "next/cache";
import { deleteDraftStoryAction, discardDraftRevisionAction } from "./actions";

const mockRevalidatePath = vi.mocked(revalidatePath);

beforeEach(() => {
  mockRevalidatePath.mockClear();
  mockDeleteDraftStory.mockReset();
  mockDiscardDraftRevision.mockReset();
  mockGetCurrentUser.mockReset();
});

describe("deleteDraftStoryAction", () => {
  // BUG: My Stories kept showing a just-deleted draft after confirming the
  // delete. delete_draft_story() itself succeeds (mockDeleteDraftStory
  // resolves) -- the gap is that this action never invalidates the
  // "/my-stories" route the way requestStoryTakedownAction and
  // cancelStoryTakedownAction both do a few lines below it in actions.ts.
  // The client's router.refresh() only asks Next to re-render the current
  // route; it does not, by itself, guarantee a server-rendered list that
  // was cached under that path gets rebuilt, so the deleted story could
  // still be served back to the same page. Every other mutating action in
  // this file calls revalidatePath("/my-stories") on success -- this one
  // should too.
  it("revalidates /my-stories after a successful delete", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDeleteDraftStory.mockResolvedValue(undefined);

    const result = await deleteDraftStoryAction("story-1", 1);

    expect(result.ok).toBe(true);
    expect(mockDeleteDraftStory).toHaveBeenCalledWith("story-1", 1);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/my-stories");
  });

  it("does not revalidate when the delete itself fails", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDeleteDraftStory.mockRejectedValue(new Error("nope"));

    const result = await deleteDraftStoryAction("story-1", 1);

    expect(result.ok).toBe(false);
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("rejects when there is no authenticated user, without touching the RPC", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const result = await deleteDraftStoryAction("story-1", 1);

    expect(result.ok).toBe(false);
    expect(mockDeleteDraftStory).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});

describe("deleteDraftStoryAction error messages", () => {
  it("explains a story that went to review while the page was open", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDeleteDraftStory.mockRejectedValue(
      new Error("Story abc is waiting for review and cannot be deleted"),
    );

    const result = await deleteDraftStoryAction("story-1", 1);

    expect(result).toEqual({
      ok: false,
      error:
        "This is waiting to be published, so it can't be removed. Reopen it for editing first.",
    });
  });

  it("never shows raw Postgres text for an unknown failure", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDeleteDraftStory.mockRejectedValue(
      new Error(
        "Only a never-published draft or private story can be deleted (story abc)",
      ),
    );

    const result = await deleteDraftStoryAction("story-1", 1);

    expect(result).toEqual({
      ok: false,
      error: "Could not delete this story.",
    });
  });
});

describe("discardDraftRevisionAction", () => {
  const storyId = "11111111-1111-4111-8111-111111111111";

  it("discards the edit and revalidates My Stories", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDiscardDraftRevision.mockResolvedValue(undefined);

    const result = await discardDraftRevisionAction(storyId, 3);

    expect(result.ok).toBe(true);
    expect(mockDiscardDraftRevision).toHaveBeenCalledWith(storyId, 3);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/my-stories");
  });

  it("rejects malformed input without touching the RPC", async () => {
    mockGetCurrentUser.mockResolvedValue(user);

    const result = await discardDraftRevisionAction("not-a-uuid", 0);

    expect(result.ok).toBe(false);
    expect(mockDiscardDraftRevision).not.toHaveBeenCalled();
  });

  it("rejects when there is no authenticated user", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const result = await discardDraftRevisionAction(storyId, 3);

    expect(result.ok).toBe(false);
    expect(mockDiscardDraftRevision).not.toHaveBeenCalled();
  });

  it("explains a stale page instead of showing Postgres text", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    mockDiscardDraftRevision.mockRejectedValue(
      new Error("Stale version for story abc (expected 3, got 4)"),
    );

    const result = await discardDraftRevisionAction(storyId, 3);

    expect(result).toEqual({
      ok: false,
      error:
        "This story changed while the page was open. Refresh and try again.",
    });
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});
