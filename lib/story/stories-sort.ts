import { z } from "zod";

/**
 * Sort order for the public Stories tab. Pure, no I/O. It only REORDERS the
 * page of already-public, approved, published stories the server fetched; it
 * never reaches the database query (Rules 10, 12). The `sort` URL param is an
 * allowlist, parsed with Zod: anything unrecognised means the default.
 *
 * Direction is "asc" | "desc" for every key; the UI spells out what that means
 * per key (title: A-Z / Z-A, dates: oldest / newest first). Stories with
 * nothing to sort on (no trip year) always go last, in both directions.
 */
export const STORIES_SORT_KEYS = ["published", "title", "tripYear"] as const;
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

/** The direction a key starts in when chosen (A-Z, newest first). */
export const STORIES_NATURAL_DIRECTION: Record<
  StoriesSortKey,
  StoriesSortDirection
> = {
  published: "desc",
  title: "asc",
  tripYear: "desc",
};

const sortParamSchema = z
  .string()
  .regex(/^(published|title|tripYear):(asc|desc)$/);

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
};

/** A reordered copy of `stories`; the input is never mutated. Ties keep order. */
export function sortStories<T extends SortableStory>(
  stories: readonly T[],
  sort: StoriesSort,
  locale: string,
): T[] {
  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: "base",
  });
  const sign = sort.direction === "asc" ? 1 : -1;
  const byNumber = (a: number | null, b: number | null) => {
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    return (a - b) * sign;
  };
  const comparators: Record<StoriesSortKey, (a: T, b: T) => number> = {
    published: (a, b) =>
      byNumber(Date.parse(a.published_at), Date.parse(b.published_at)),
    title: (a, b) => collator.compare(a.title.trim(), b.title.trim()) * sign,
    tripYear: (a, b) => byNumber(a.trip_year, b.trip_year),
  };
  return [...stories].sort(comparators[sort.key]);
}
