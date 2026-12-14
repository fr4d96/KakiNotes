import type { Database } from "@/types/database";
import { formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/i18n/locales";

/**
 * One row of list_my_notifications(). Declared by hand rather than taken
 * from the generated type because `supabase gen types` marks every RETURNS
 * TABLE column non-null -- read_at is the one column here whose null is the
 * whole point (null = unread).
 */
export type NotificationRow = {
  id: string;
  kind: Database["public"]["Enums"]["notification_kind"];
  story_id: string;
  revision_id: string;
  story_title: string;
  story_slug: string;
  /** The moderator's user-facing reason -- only for story_rejected / story_changes_requested. */
  reason: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationView = {
  id: string;
  href: string;
  /**
   * A key into messages/<locale>.json's `notifications.kinds`, not the
   * sentence: this module is imported by a Server Component and a Client
   * Component alike, and the heading is the same fact in both. The
   * rendering component resolves it.
   */
  headingKey: NotificationRow["kind"];
  /** The story title, quoted by the renderer -- kept separate so it can be truncated on its own. */
  title: string;
  /** Moderator's reason, shown under the title when present. */
  reason: string | null;
  unread: boolean;
  createdAt: string;
};

/**
 * Turns an inbox row into what the bell renders. The DB deliberately stores
 * no route (see the 20260911100000 header): where a kind LEADS is an
 * application concern, and keeping it here means moving a page never needs
 * a data migration.
 *
 *   story_submitted -> the moderator's review page, keyed by revision id
 *                      (the same key /moderation/stories lists). Since
 *                      publish-on-submit this only survives when an
 *                      automatic publish failed.
 *   story_needs_review -> /moderation/published, the post-publication
 *                      review queue.
 *   story_published -> the public story page, by slug -- the thing the
 *                      contributor actually wants to see is their story,
 *                      live.
 *   story_rejected / story_changes_requested -> /my-stories, where the
 *                      story now sits with its "Not approved" / "Changes
 *                      requested" badge. The reason itself travels IN the
 *                      notification: no contributor page shows it (see
 *                      20260912100000), so this line is where they read it.
 *
 * Pure and `server-only`-free so the client bell and its tests can import
 * it directly.
 */
export function describeNotification(row: NotificationRow): NotificationView {
  const base = {
    id: row.id,
    title: row.story_title,
    reason: row.reason,
    unread: row.read_at === null,
    createdAt: row.created_at,
  };
  switch (row.kind) {
    case "story_submitted":
      return {
        ...base,
        headingKey: row.kind,
        href: `/moderation/stories/${row.revision_id}`,
      };
    case "story_published":
      return {
        ...base,
        headingKey: row.kind,
        href: `/stories/${row.story_slug}`,
      };
    case "story_needs_review":
      return { ...base, headingKey: row.kind, href: "/moderation/published" };
    case "story_rejected":
    case "story_changes_requested":
      return { ...base, headingKey: row.kind, href: "/my-stories" };
  }
}

/**
 * "just now" / "5m" / "3h" / "2d" / a short date. Relative for anything
 * under a week because that is when an inbox line is actually being
 * decided on; an absolute date past that, because "9d" makes the reader
 * do arithmetic to find out which day it was.
 */
export type NotificationAgeTranslator = (
  key: "justNow" | "minutes" | "hours" | "days",
  values?: { count: number },
) => string;

export function formatNotificationAge(
  iso: string,
  now = Date.now(),
  t?: NotificationAgeTranslator,
  locale: Locale = "en",
): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  // English defaults, so a caller with no translator -- and this module's
  // existing tests -- gets exactly the strings it produced before.
  const say: NotificationAgeTranslator =
    t ??
    ((key, values) =>
      key === "justNow"
        ? "just now"
        : key === "minutes"
          ? `${values?.count}m`
          : key === "hours"
            ? `${values?.count}h`
            : `${values?.count}d`);

  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return say("justNow");
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return say("minutes", { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return say("hours", { count: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return say("days", { count: days });
  return formatDate(then, locale, { year: undefined });
}

/** Badge text: exact up to 9, then "9+" so the pill never grows. */
export function formatUnreadBadge(count: number): string | null {
  if (count <= 0) return null;
  return count > 9 ? "9+" : String(count);
}

/**
 * A position in the caller's inbox: the (created_at, id) of the last row
 * already shown. list_my_notifications_page() returns the rows after it.
 * `createdAt` is Postgres's own string ("...+00:00"), passed back verbatim.
 */
export type NotificationsCursor = { createdAt: string; id: string };

export type NotificationsPage = {
  rows: NotificationRow[];
  /** null when this page reached the end of the inbox. */
  nextCursor: NotificationsCursor | null;
};

/**
 * The inbox order the RPC uses: created_at desc, then id desc. Postgres
 * compares uuids bytewise, which is the same order as comparing their
 * lowercase hex strings, so a string compare matches it exactly.
 */
function compareNewestFirst(a: NotificationRow, b: NotificationRow): number {
  const byTime = Date.parse(b.created_at) - Date.parse(a.created_at);
  if (byTime !== 0) return byTime;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/**
 * Union of two row lists by id, newest first. Where both have a row, the
 * `fresh` copy wins (its read_at is the newer truth). Used when the page
 * re-renders with a new first page while older pages are already loaded:
 * a row pushed off page one by a newer notification is still kept from
 * `kept`, so nothing between the pages goes missing.
 */
export function mergeNotificationRows(
  fresh: NotificationRow[],
  kept: NotificationRow[],
): NotificationRow[] {
  const byId = new Map<string, NotificationRow>();
  for (const row of kept) byId.set(row.id, row);
  for (const row of fresh) byId.set(row.id, row);
  return [...byId.values()].sort(compareNewestFirst);
}
