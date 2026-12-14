import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/story/moderation", () => ({
  beginStoryPublicationAttempt: vi.fn(),
  finalizeStoryPublication: vi.fn(),
  getRevisionPublicationContext: vi.fn(),
}));
vi.mock("@/lib/story/image-pipeline", () => ({
  copyStoryMediaToPublic: vi.fn(),
}));
vi.mock("@/lib/story/approve-revision", () => ({
  invalidatePublicCacheSafely: vi.fn(),
}));
vi.mock("@/lib/log", () => ({ logAppEvent: vi.fn() }));

import { publishSubmission } from "./publish-submission";

function deps(overrides: Record<string, unknown> = {}) {
  return {
    getContext: vi.fn().mockResolvedValue({
      storyId: "story-1",
      slug: "my-story",
      title: "My story",
      revisionStatus: "submitted",
      lifecycleStatus: "pending_review",
      media: [
        {
          mediaId: "m-drive",
          sortOrder: 0,
          isCover: true,
          altText: null,
          caption: null,
          decorative: false,
          processingState: "processed",
          storageBackend: "google_drive",
        },
        {
          mediaId: "m-supabase",
          sortOrder: 1,
          isCover: false,
          altText: null,
          caption: null,
          decorative: false,
          processingState: "processed",
          storageBackend: "supabase",
        },
      ],
    }),
    beginAttempt: vi.fn().mockResolvedValue("attempt-1"),
    copyMedia: vi.fn().mockResolvedValue(undefined),
    finalize: vi.fn().mockResolvedValue(undefined),
    invalidate: vi.fn(),
    ...overrides,
  } as unknown as Parameters<typeof publishSubmission>[2];
}

describe("publishSubmission", () => {
  it("publishes through the shared path and refreshes the public pages", async () => {
    const d = deps();
    const result = await publishSubmission(
      "rev-1",
      "story.publish_on_submit",
      d,
    );

    expect(result).toEqual({ ok: true, slug: "my-story" });
    expect(d!.beginAttempt).toHaveBeenCalledWith("rev-1");
    // Only the Supabase photo is copied; a Drive derivative already is the public file.
    expect(d!.copyMedia).toHaveBeenCalledTimes(1);
    expect(d!.copyMedia).toHaveBeenCalledWith("m-supabase", "attempt-1");
    expect(d!.finalize).toHaveBeenCalledWith(
      expect.objectContaining({
        revisionId: "rev-1",
        approvalAttemptId: "attempt-1",
      }),
    );
    expect(d!.invalidate).toHaveBeenCalledWith(
      "my-story",
      "story.publish_on_submit",
    );
  });

  it("does not throw when the caller may not publish (left for a moderator)", async () => {
    const d = deps({
      getContext: vi
        .fn()
        .mockRejectedValue(new Error("Not allowed to publish this revision")),
    });
    const result = await publishSubmission(
      "rev-1",
      "story.publish_on_submit",
      d,
    );

    expect(result).toEqual({
      ok: false,
      error: "Not allowed to publish this revision",
    });
    expect(d!.beginAttempt).not.toHaveBeenCalled();
    expect(d!.invalidate).not.toHaveBeenCalled();
  });

  it("stops before finalizing when a photo copy fails, and leaves pages alone", async () => {
    const d = deps({
      copyMedia: vi.fn().mockRejectedValue(new Error("storage down")),
    });
    const result = await publishSubmission(
      "rev-1",
      "story.publish_on_submit",
      d,
    );

    expect(result.ok).toBe(false);
    expect(d!.finalize).not.toHaveBeenCalled();
    expect(d!.invalidate).not.toHaveBeenCalled();
  });
});
