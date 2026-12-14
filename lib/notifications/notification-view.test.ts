import { describe, expect, it } from "vitest";
import {
  describeNotification,
  formatNotificationAge,
  formatUnreadBadge,
  mergeNotificationRows,
  type NotificationRow,
} from "./notification-view";

const base: NotificationRow = {
  id: "n1",
  kind: "story_submitted",
  story_id: "s1",
  revision_id: "r1",
  story_title: "Picking kiwifruit in Te Puke",
  story_slug: "picking-kiwifruit-abc123",
  reason: null,
  read_at: null,
  created_at: "2026-09-11T10:00:00Z",
};

describe("describeNotification", () => {
  it("sends a moderator to the review page keyed by revision id", () => {
    const view = describeNotification(base);
    expect(view.href).toBe("/moderation/stories/r1");
    expect(view.headingKey).toBe("story_submitted");
    expect(view.title).toBe("Picking kiwifruit in Te Puke");
    expect(view.unread).toBe(true);
  });

  it("sends a contributor to their live story by slug", () => {
    const view = describeNotification({
      ...base,
      kind: "story_published",
      read_at: "2026-09-11T11:00:00Z",
    });
    expect(view.href).toBe("/stories/picking-kiwifruit-abc123");
    expect(view.headingKey).toBe("story_published");
    expect(view.unread).toBe(false);
  });

  it("sends a rejected story to My Stories and carries the moderator's reason", () => {
    const view = describeNotification({
      ...base,
      kind: "story_rejected",
      reason: "Please remove the employer's full name.",
    });
    expect(view.href).toBe("/my-stories");
    expect(view.headingKey).toBe("story_rejected");
    expect(view.reason).toBe("Please remove the employer's full name.");
  });

  it("does the same for changes requested", () => {
    const view = describeNotification({
      ...base,
      kind: "story_changes_requested",
      reason: "Add a bit about the visa timeline.",
    });
    expect(view.href).toBe("/my-stories");
    expect(view.headingKey).toBe("story_changes_requested");
    expect(view.reason).toBe("Add a bit about the visa timeline.");
  });

  it("sends a moderator to the post-publication review queue", () => {
    const view = describeNotification({ ...base, kind: "story_needs_review" });
    expect(view.href).toBe("/moderation/published");
    expect(view.headingKey).toBe("story_needs_review");
  });

  it("leaves reason null for kinds that have none", () => {
    expect(describeNotification(base).reason).toBeNull();
  });
});

describe("formatNotificationAge", () => {
  const now = Date.parse("2026-09-11T12:00:00Z");
  it.each([
    ["2026-09-11T11:59:30Z", "just now"],
    ["2026-09-11T11:55:00Z", "5m"],
    ["2026-09-11T09:00:00Z", "3h"],
    ["2026-09-09T12:00:00Z", "2d"],
  ])("%s -> %s", (iso, expected) => {
    expect(formatNotificationAge(iso, now)).toBe(expected);
  });

  it("switches to a short date after a week", () => {
    // Day-of-month is left loose on purpose: toLocaleDateString renders in
    // the machine's own zone, and noon UTC on the 30th is already the 31st
    // in New Zealand.
    const out = formatNotificationAge("2026-08-30T12:00:00Z", now);
    expect(out).toMatch(/^3[01] Aug$/);
  });

  it("never shows a negative age for a clock slightly ahead of the server", () => {
    expect(formatNotificationAge("2026-09-11T12:00:20Z", now)).toBe("just now");
  });

  it("returns an empty string for an unparseable timestamp", () => {
    expect(formatNotificationAge("not a date", now)).toBe("");
  });
});

describe("formatUnreadBadge", () => {
  it("hides at zero, is exact to nine, then caps", () => {
    expect(formatUnreadBadge(0)).toBeNull();
    expect(formatUnreadBadge(1)).toBe("1");
    expect(formatUnreadBadge(9)).toBe("9");
    expect(formatUnreadBadge(10)).toBe("9+");
    expect(formatUnreadBadge(250)).toBe("9+");
  });
});

describe("mergeNotificationRows", () => {
  const base: NotificationRow = {
    id: "00000000-0000-4000-8000-000000000001",
    kind: "story_published",
    story_id: "s",
    revision_id: "r",
    story_title: "T",
    story_slug: "t",
    reason: null,
    read_at: null,
    created_at: "2026-09-12T10:00:00+00:00",
  };
  const at = (id: string, created_at: string, read_at: string | null = null) =>
    ({ ...base, id, created_at, read_at }) as NotificationRow;

  it("orders newest first, breaking created_at ties by id descending like the RPC", () => {
    const tie = "2026-09-12T10:00:00+00:00";
    const merged = mergeNotificationRows(
      [at("00000000-0000-4000-8000-00000000000a", tie)],
      [
        at("00000000-0000-4000-8000-00000000000f", tie),
        at("00000000-0000-4000-8000-000000000003", "2026-09-12T11:00:00Z"),
      ],
    );
    expect(merged.map((r) => r.id.slice(-1))).toEqual(["3", "f", "a"]);
  });

  it("keeps one copy per id, preferring the fresh one", () => {
    const id = "00000000-0000-4000-8000-000000000002";
    const merged = mergeNotificationRows(
      [at(id, "2026-09-12T10:00:00+00:00", "2026-09-12T12:00:00+00:00")],
      [at(id, "2026-09-12T10:00:00+00:00", null)],
    );
    expect(merged).toHaveLength(1);
    expect(merged[0].read_at).toBe("2026-09-12T12:00:00+00:00");
  });
});
