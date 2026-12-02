import {
  SHARED_NATURAL_DIRECTION,
  SHARED_SORT_KEYS,
  parseTripDate,
  sortByStoryFields,
  timestampOf,
} from "./story-sort-core";

/**
 * Sort for the contributor "My Stories" list. No React, no I/O: the view
 * feeds it the already-filtered stories and gets a new array back (the input
 * is never mutated).
 *
 * The same five sorts, order and wording as the public Stories tab
 * (lib/story/stories-sort.ts); both run through lib/story/story-sort-core.ts.
 * Only the first key differs in what it reads: here "updated" (last edited),
 * since a draft has no publish time. "Date created" was dropped on 2026-12-02
 * when the two lists were made to match; a stored "created:*" preference
 * falls back to the default.
 */

export const MY_STORIES_SORT_KEYS = ["updated", ...SHARED_SORT_KEYS] as const;
export type MyStoriesSortKey = (typeof MY_STORIES_SORT_KEYS)[number];

export type MyStoriesSortDirection = "asc" | "desc";

export type MyStoriesSort = {
  key: MyStoriesSortKey;
  direction: MyStoriesSortDirection;
};

/** "Last edited, newest first": the order the page has always had. */
export const DEFAULT_MY_STORIES_SORT: MyStoriesSort = {
  key: "updated",
  direction: "desc",
};

/**
 * The direction a key starts in when a contributor picks it. Switching key
 * resets to this instead of carrying the old direction over (which turned
 * "Title" into Z-A straight after the default "newest first").
 */
export const NATURAL_DIRECTION: Record<
  MyStoriesSortKey,
  MyStoriesSortDirection
> = { updated: "desc", ...SHARED_NATURAL_DIRECTION };

/** The sort a key starts with when chosen. */
export function sortForKey(key: MyStoriesSortKey): MyStoriesSort {
  return { key, direction: NATURAL_DIRECTION[key] };
}

/** The slice of a story the comparator reads. */
export type SortableStory = {
  title: string | null;
  trip_start_date: string | null;
  updated_at: string | null;
};

export function serializeMyStoriesSort(sort: MyStoriesSort): string {
  return `${sort.key}:${sort.direction}`;
}

/** Validates a stored value; anything unrecognised falls back to the default. */
export function parseMyStoriesSort(
  value: string | null | undefined,
): MyStoriesSort {
  if (typeof value !== "string") return DEFAULT_MY_STORIES_SORT;
  const [key, direction, ...rest] = value.split(":");
  if (
    rest.length === 0 &&
    (MY_STORIES_SORT_KEYS as readonly string[]).includes(key) &&
    (direction === "asc" || direction === "desc")
  ) {
    return { key: key as MyStoriesSortKey, direction };
  }
  return DEFAULT_MY_STORIES_SORT;
}

/**
 * Returns a copy of `stories` ordered by `sort`. `locale` drives the title
 * collation (Intl.Collator, so "Étienne" sits with E and zh-CN follows
 * pinyin).
 */
export function sortMyStories<T extends SortableStory>(
  stories: readonly T[],
  sort: MyStoriesSort,
  locale: string,
): T[] {
  return sortByStoryFields(
    stories,
    (s) => {
      const trip = parseTripDate(s.trip_start_date);
      return {
        recent: timestampOf(s.updated_at),
        title: s.title,
        tripYear: trip?.year ?? null,
        tripMonth: trip?.month ?? null,
      };
    },
    sort.key === "updated" ? "recent" : sort.key,
    sort.direction,
    locale,
  );
}
