import { vocabName } from "@/lib/i18n/vocab";
import { stringList } from "@/lib/story/card-fields";
import type { Locale } from "@/i18n/locales";

/**
 * Pure helpers for the public contributor profile
 * (app/(public)/_shared/contributor-profile.tsx).
 *
 * Every value here is derived from what the page already holds: the facts
 * row from contributor_public_facts() (the single definition of "what is
 * publicly true about this contributor", Engineering Rules 10/12) and the
 * published story cards from list_published_stories(). Nothing re-queries,
 * and nothing adds a value the facts row does not already contain -- the
 * story cards only decide the ORDER the facts are shown in.
 */

/** One region as contributor_public_facts() returns it, after narrowing. */
export type ProfileRegion = {
  /** The English (canonical) name: the key the story cards carry too. */
  key: string;
  /** The name in the visitor's language. */
  label: string;
};

/**
 * contributor.regions is jsonb since 20260914092352: an array of
 * `{name, name_zh_cn}` objects (Json), not the bare string[] it used to be.
 * Narrowed defensively -- a malformed entry renders nothing rather than
 * "[object Object]" or "undefined".
 */
export function contributorRegions(
  regions: unknown,
  locale: Locale,
): ProfileRegion[] {
  if (!Array.isArray(regions)) return [];
  const out: ProfileRegion[] = [];
  for (const entry of regions) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as { name?: unknown; name_zh_cn?: unknown };
    if (typeof row.name !== "string" || row.name.length === 0) continue;
    out.push({
      key: row.name,
      label: vocabName(
        {
          name: row.name,
          name_zh_cn:
            typeof row.name_zh_cn === "string" ? row.name_zh_cn : null,
        },
        locale,
      ),
    });
  }
  return out;
}

type StoryFacets = { tags: unknown; regions: unknown };

/** How many of the given stories carry each tag (by its stored name). */
export function tagCounts(
  stories: readonly StoryFacets[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const story of stories) {
    // A story lists a tag once; Set guards against a duplicated row anyway.
    for (const tag of new Set(stringList(story.tags))) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return counts;
}

/** How many of the given stories are set in each region (English name). */
export function regionCounts(
  stories: readonly StoryFacets[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const story of stories) {
    if (!Array.isArray(story.regions)) continue;
    const names = new Set<string>();
    for (const entry of story.regions) {
      const name =
        entry && typeof entry === "object"
          ? (entry as { region_name?: unknown }).region_name
          : null;
      if (typeof name === "string" && name.length > 0) names.add(name);
    }
    for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

/**
 * The given items, most frequent first. Ties (and items no loaded story
 * carries, e.g. a tag only used by a story past the 24-card page) keep their
 * incoming order, which is the database's alphabetical order -- so the list
 * is stable from one visit to the next. Returns a new array; never drops or
 * adds an item.
 */
export function rankByFrequency<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  counts: ReadonlyMap<string, number>,
): T[] {
  return items
    .map((item, index) => ({ item, index, n: counts.get(keyOf(item)) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.index - b.index)
    .map(({ item }) => item);
}

/**
 * Trip years as one short label: "2024", or "2022–25" for a range (the full
 * "2022–2025" wraps in a third of a phone's width). A range across a
 * century keeps both years whole ("1999–2001"). The
 * facts row lists distinct years newest first; any order is accepted.
 * null when there are none.
 */
export function yearSpan(years: readonly number[] | null | undefined): {
  label: string;
  count: number;
} | null {
  const valid = (years ?? []).filter((y) => Number.isInteger(y));
  if (valid.length === 0) return null;
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  return {
    label:
      min === max
        ? String(min)
        : Math.floor(min / 100) === Math.floor(max / 100)
          ? `${min}–${String(max % 100).padStart(2, "0")}`
          : `${min}–${max}`,
    count: new Set(valid).size,
  };
}

/**
 * Up to `max` distinct cover URLs, in story order, for the profile's photo
 * banner. Stories without a cover are skipped.
 */
export function bannerCovers(
  covers: readonly (string | null)[],
  max = 3,
): string[] {
  const out: string[] = [];
  for (const url of covers) {
    if (url && !out.includes(url)) out.push(url);
    if (out.length === max) break;
  }
  return out;
}
