/**
 * The one comparator behind both story lists' sorts: the public Stories tab
 * (lib/story/stories-sort.ts) and the contributor's My Stories
 * (lib/story/my-stories-sort.ts). Both offer the same five sorts, in the same
 * order, with the same wording (2026-12-02):
 *
 *   newest · title · trip date · trip year · trip month
 *
 * The only per-list difference is what "newest" reads: the publish time on
 * the public list, the last edit on My Stories (drafts have no publish time).
 * Each list maps its own row onto `StorySortFields`; everything after that is
 * shared, so the two can never drift apart again.
 *
 * Pure, no I/O. Rows with nothing to sort on (untitled for `title`, no trip
 * date for the trip keys) always go LAST, in both directions.
 */

/** The four keys both lists share after their own "newest" key. */
export const SHARED_SORT_KEYS = [
  "title",
  "tripDate",
  "tripYear",
  "tripMonth",
] as const;
export type SharedSortKey = (typeof SHARED_SORT_KEYS)[number];

export type SortDirection = "asc" | "desc";

/**
 * The direction a shared key starts in when chosen: A-Z and Jan-Dec read
 * naturally ascending, dates newest first. The "newest" key is always desc.
 */
export const SHARED_NATURAL_DIRECTION: Record<SharedSortKey, SortDirection> = {
  title: "asc",
  tripDate: "desc",
  tripYear: "desc",
  tripMonth: "asc",
};

/** What the comparator reads, already normalised by each list. */
export type StorySortFields = {
  /** Epoch ms of the list's "newest" timestamp, or null. */
  recent: number | null;
  title: string | null;
  tripYear: number | null;
  /** 1-12, or null. */
  tripMonth: number | null;
};

/** Year and month (1-12) of a `date` column's "YYYY-MM-DD", or null. */
export function parseTripDate(
  value: string | null | undefined,
): { year: number; month: number } | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

/** Epoch ms of an ISO timestamp, or null when missing or unparseable. */
export function timestampOf(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * A reordered copy of `items` (the input is never mutated). `key` is either
 * "recent" (the list's own newest key) or a shared key. Ties keep their
 * incoming order (Array.prototype.sort is stable) except where a secondary
 * key is specified below.
 */
export function sortByStoryFields<T>(
  items: readonly T[],
  fieldsOf: (item: T) => StorySortFields,
  key: "recent" | SharedSortKey,
  direction: SortDirection,
  locale: string,
): T[] {
  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: "base",
  });
  const sign = direction === "asc" ? 1 : -1;
  const fields = new Map(items.map((item) => [item, fieldsOf(item)]));
  const f = (item: T) => fields.get(item)!;

  const titleOf = (x: StorySortFields) => x.title?.trim() || null;
  // Title ascending, untitled last; used as a secondary key, so it ignores
  // the chosen direction (a tie-break should not flip with it).
  const byTitle = (a: StorySortFields, b: StorySortFields) => {
    const at = titleOf(a);
    const bt = titleOf(b);
    if (!at || !bt) return at === bt ? 0 : at ? -1 : 1;
    return collator.compare(at, bt);
  };
  // Nullable numbers: null always last, otherwise `sign`-ordered.
  const byNumber = (a: number | null, b: number | null) => {
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    return (a - b) * sign;
  };
  const monthIndex = (x: StorySortFields) =>
    x.tripYear !== null && x.tripMonth !== null
      ? x.tripYear * 12 + x.tripMonth
      : null;

  const comparators: Record<
    "recent" | SharedSortKey,
    (a: StorySortFields, b: StorySortFields) => number
  > = {
    recent: (a, b) => byNumber(a.recent, b.recent),
    title: (a, b) => {
      const at = titleOf(a);
      const bt = titleOf(b);
      if (!at || !bt) return at === bt ? 0 : at ? -1 : 1;
      return collator.compare(at, bt) * sign;
    },
    tripDate: (a, b) => byNumber(monthIndex(a), monthIndex(b)),
    tripYear: (a, b) => byNumber(a.tripYear, b.tripYear) || byTitle(a, b),
    tripMonth: (a, b) =>
      byNumber(a.tripMonth, b.tripMonth) ||
      byNumber(a.tripYear, b.tripYear) ||
      byTitle(a, b),
  };

  const compare = comparators[key];
  return [...items].sort((a, b) => compare(f(a), f(b)));
}
