import { z } from "zod";
import {
  SHARED_NATURAL_DIRECTION,
  SHARED_SORT_KEYS,
  parseTripDate,
  sortByStoryFields,
  timestampOf,
} from "./story-sort-core";

/**
 * Sort order for the public Stories tab. Pure, no I/O. It only REORDERS the
 * page of already-public, approved, published stories the server fetched; it
 * never reaches the database query (Rules 10, 12). The `sort` URL param is an
 * allowlist, parsed with Zod: anything unrecognised means the default.
 *
 * The same five sorts, order and wording as My Stories
 * (lib/story/my-stories-sort.ts); both run through
 * lib/story/story-sort-core.ts. Only the first key differs in what it reads:
 * here "published" (the publish time).
 */
export const STORIES_SORT_KEYS = ["published", ...SHARED_SORT_KEYS] as const;
export type StoriesSortKey = (typeof STORIES_SORT_KEYS)[number];
export type StoriesSortDirection = "asc" | "desc";
export type StoriesSort = {
  key: StoriesSortKey;
  direction: StoriesSortDirection;
};

/** The order the list is fetched in: newest published first. */
export const DEFAULT_STORIES_SORT: StoriesSort = {
  key: "published",
  direction: "desc",
};

/** The direction a key starts in when chosen (A-Z, newest first, Jan-Dec). */
export const STORIES_NATURAL_DIRECTION: Record<
  StoriesSortKey,
  StoriesSortDirection
> = { published: "desc", ...SHARED_NATURAL_DIRECTION };

const sortParamSchema = z
  .string()
  .regex(new RegExp(`^(${STORIES_SORT_KEYS.join("|")}):(asc|desc)$`));

export function serializeStoriesSort(sort: StoriesSort): string {
  return `${sort.key}:${sort.direction}`;
}

/** Never throws; a bad or repeated value falls back to the default. */
export function parseStoriesSort(
  raw: string | string[] | undefined,
): StoriesSort {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = sortParamSchema.safeParse(value);
  if (!parsed.success) return DEFAULT_STORIES_SORT;
  const [key, direction] = parsed.data.split(":");
  return {
    key: key as StoriesSortKey,
    direction: direction as StoriesSortDirection,
  };
}

export type SortableStory = {
  title: string;
  published_at: string;
  trip_year: number | null;
  trip_start_date?: string | null;
};

/** A reordered copy of `stories`; the input is never mutated. */
export function sortStories<T extends SortableStory>(
  stories: readonly T[],
  sort: StoriesSort,
  locale: string,
): T[] {
  return sortByStoryFields(
    stories,
    (s) => {
      const trip = parseTripDate(s.trip_start_date);
      return {
        recent: timestampOf(s.published_at),
        title: s.title,
        // trip_year is the revision's own year; the start date only adds
        // the month (and stands in for a missing year).
        tripYear: s.trip_year ?? trip?.year ?? null,
        tripMonth: trip?.month ?? null,
      };
    },
    sort.key === "published" ? "recent" : sort.key,
    sort.direction,
    locale,
  );
}
