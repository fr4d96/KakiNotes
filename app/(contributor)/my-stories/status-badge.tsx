import { useTranslations } from "next-intl";

// The labels live in messages/<locale>.json under `storyStatus`, keyed by
// the story_lifecycle_status enum value itself. "Private", not "Saved" or
// "Unpublished": it says who can see it, which is the only thing the
// contributor actually chose.

// One colour per status (2026-12-15, owner: My Stories is now one mixed
// list, so a status has to read at a glance). Fixed semantic tokens in
// app/globals.css, not the user's accent:
//   amber  -- yours to finish (draft, sent back)
//   violet -- someone else is holding it (in review, awaiting your approval)
//   green  -- live
//   plum   -- private: finished, kept to yourself, not a problem state
//   red    -- not approved; grey -- archived (over)
const STATUS_STYLES: Record<string, string> = {
  draft: "bg-status-draft-bg text-status-draft",
  changes_requested: "bg-status-draft-bg text-status-draft",
  pending_review: "bg-status-review-bg text-status-review",
  awaiting_contributor_approval: "bg-status-review-bg text-status-review",
  published: "bg-status-published-bg text-status-published",
  private: "bg-status-private-bg text-status-private",
  rejected: "bg-destructive/12 text-destructive",
  archived: "bg-surface-muted text-foreground/55",
};

export function StatusBadge({ status }: { status: string }) {
  const t = useTranslations("storyStatus");
  // An enum value this app has not been taught yet renders as itself rather
  // than as a missing-message error.
  const label = t.has(status as never) ? t(status as never) : status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
        STATUS_STYLES[status] ?? STATUS_STYLES.draft
      }`}
    >
      {label}
    </span>
  );
}
