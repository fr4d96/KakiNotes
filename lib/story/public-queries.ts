import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { getImageUrl } from "@/lib/story/image-url";
import type { CostBand } from "@/lib/validation/discovery";

// Every function here is deliberately cookie-free (lib/supabase/public.ts)
// rather than the session-bound lib/supabase/server.ts client: every RPC
// this module calls is one of the handful actually granted to `anon`
// (get_published_story, list_published_stories, get_published_story_media,
// list_public_contributors, get_public_contributor), so no session was ever needed to answer them --
// and a function that reads no cookies is one unstable_cache() is allowed
// to wrap.
//
// What that buys, and what changed on 2026-09-14 (Simplified Chinese):
//
//   The root layout now reads the language cookie (i18n/request.ts) to
//   choose <html lang> and the UI language, and a cookie read makes every
//   route beneath it render per request -- so the `revalidate` exports on
//   the public pages became no-ops and were removed. The HTML must be
//   re-rendered per request (it differs by language); the DATA does not (it
//   is identical in both), so where a page GENUINELY lost a cache, the same
//   window moved down to the data layer via unstable_cache().
//
//   Which pages genuinely lost one is the part worth checking rather than
//   assuming, because only ONE did. Read off the pre-i18n production build:
//
//     /                      (Static)   Revalidate 1m   <- really was ISR
//     /costs                 (Static)   Revalidate 1h   <- really was ISR
//     /stories/[id]          (Dynamic)  Revalidate --   <- never engaged
//     /contributors/[slug]   (Dynamic)  Revalidate --   <- never engaged
//
//   `/` and `/costs` prerendered and held their window; the two [param]
//   routes reported as Dynamic with an EMPTY Revalidate column despite
//   exporting `revalidate = 60`, i.e. they were already re-querying on
//   every single request. So listPublishedStoriesCached() below (used by
//   `/`) preserves a window that existed, while wrapping the story and
//   contributor readers would have ADDED a 60s staleness window those two
//   routes never had -- on the surfaces where staleness is least
//   acceptable (Engineering Rule 12). They deliberately call the UNCACHED
//   functions; see the header comments on those two pages.
//
//   The two index pages, /stories and /contributors, are unchanged: they
//   await searchParams, were never cacheable, and call the UNCACHED
//   functions so a filter result is always fresh. Note the cost that leaves
//   in place: /stories issues 4 round trips per visit (regions,
//   destinations, tags, stories) plus middleware's
//   get_published_story existence check, on every request.
//
// On-demand invalidation still works. unstable_cache() entries carry
// implicit "soft" tags for the route path they were filled under
// (_N_T_/stories/<slug>, _N_T_/, ...), which is exactly what
// revalidatePath() revalidates -- so lib/story/public-cache.ts's existing
// helpers keep purging them. The explicit PUBLIC_*_TAG tags below are a
// second, path-independent handle those helpers also use, so an entry
// filled under one path (a story card on /) is not left behind when the
// story is taken down from another.
//
// `use cache` / Cache Components is the Next 16 replacement for
// unstable_cache(), and the docs mark this API as superseded -- but `use
// cache` only works under the `cacheComponents` flag, which changes the
// rendering model of the whole app. That is a migration in its own right,
// not a side effect of adding a language.

export const PUBLIC_STORIES_TAG = "public-stories";
/**
 * No reader caches under this tag today -- `/contributors/[slug]` reads
 * fresh (see above). It stays because lib/story/public-cache.ts and
 * app/(contributor)/actions.ts revalidate it beside their revalidatePath()
 * calls, so the contract is already in place for any future cached
 * contributor reader; revalidating an unused tag is a no-op.
 */
export const PUBLIC_CONTRIBUTORS_TAG = "public-contributors";

/** The window `/` really did hold under ISR, now held at the data layer. */
const PUBLIC_REVALIDATE_SECONDS = 60;

export type PublishedStoriesFilter = {
  cursorPublishedAt?: string;
  cursorId?: string;
  limit?: number;
  regionId?: string;
  destinationId?: string;
  tagId?: string;
  tripYear?: number;
  contributorId?: string;
  costBand?: CostBand;
  hasReportedExpense?: boolean;
  excludeStoryId?: string;
  search?: string;
  /**
   * Scopes the listing to one country (Rule 10/12: a /cn page must never
   * show NZ stories and vice versa). Every call site in app/ passes this
   * explicitly -- 'new-zealand' for the existing NZ routes, 'china' for the
   * /cn routes -- rather than relying on the RPC's own 'new-zealand'
   * default, so the filter is visible at the call site, not implicit.
   */
  countrySlug?: string;
};

/**
 * Anonymous-safe: get_published_story() re-verifies every invariant itself.
 * `countrySlug` scopes the lookup to one country -- a slug belonging to the
 * other country returns no rows, identical to an unknown slug, which is
 * what keeps /stories/[id] from ever rendering a China story by slug
 * guessing and /cn/stories/[id] from ever rendering an NZ one (Rule 12).
 * Omitted entirely => no country filter (used only by callers that don't
 * yet know which country surface they're on).
 */
export async function getPublishedStoryBySlug(
  slug: string,
  countrySlug?: string,
) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_published_story", {
    p_slug: slug,
    ...(countrySlug ? { p_country_slug: countrySlug } : {}),
  });
  if (error) throw error;
  return data?.[0] ?? null;
}

/**
 * React cache() ONLY -- per-request dedupe, never across requests. It costs
 * no freshness at all (the entry dies with the request), and it stops
 * /stories/[id] issuing get_published_story twice per visit, once for
 * generateMetadata() and once for the page body. Deliberately NOT wrapped in
 * unstable_cache(): see the header for why that route must not hold a
 * cross-request window.
 */
export const getPublishedStoryBySlugDeduped = cache(getPublishedStoryBySlug);

/**
 * Round B: get_published_story_media() now also returns a `storage_backend`
 * column (round A review MUST-FIX 1) — not yet in types/database.ts (the
 * migration adding it predates this one's own regeneration; see the `as
 * never` casts throughout the Drive work). This cast is additive only:
 * every existing field keeps its original inferred type, with
 * storage_backend layered on.
 */
export type PublishedStoryMediaRow = Awaited<
  ReturnType<typeof getPublishedStoryMediaRaw>
>[number] & {
  storage_backend?: "supabase" | "google_drive";
};

async function getPublishedStoryMediaRaw(storyId: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_published_story_media", {
    p_story_id: storyId,
  });
  if (error) throw error;
  return data ?? [];
}

export async function getPublishedStoryMedia(
  storyId: string,
): Promise<PublishedStoryMediaRow[]> {
  return (await getPublishedStoryMediaRaw(storyId)) as PublishedStoryMediaRow[];
}

/** Per-request dedupe only, same rationale as getPublishedStoryBySlugDeduped. */
export const getPublishedStoryMediaDeduped = cache(getPublishedStoryMedia);

/**
 * A story's cover: the explicitly chosen photo if there is one, otherwise the
 * first photo. Never reports "no cover" for a story that has any photo.
 *
 * This is the SAME rule the SQL readers use -- `order by is_cover desc,
 * sort_order` in both list_published_stories() and, as of
 * 20260908064045_cover_falls_back_to_first_photo.sql, list_my_stories(). It
 * lives in a named function rather than inline at its one call site precisely
 * because the rule has several homes and they have to agree: they did not
 * before, which is why the public story index showed a photo while My Stories
 * showed the NoImage placeholder for the very same story.
 *
 * Relies on get_published_story_media() returning rows in `sort_order`, which
 * it does (20260803090800_story_public_reads.sql) -- so `[0]` is the first
 * photo, the same one the SQL readers pick.
 */
export function coverOf<T extends { is_cover: boolean }>(
  media: readonly T[],
): T | null {
  return media.find((item) => item.is_cover) ?? media[0] ?? null;
}

/** Most photos a home-page card will swipe through; the rest live on the story. */
export const CARD_PHOTO_LIMIT = 10;

/**
 * The swipeable photos on a home-page story card: the cover first, then the
 * rest in story order, as public URLs. Built ONLY from
 * get_published_story_media(), so it can never surface a draft, pending or
 * unapproved photo (Engineering Rules 10, 12-14) -- the same reader the
 * story page's own gallery uses, and the same URL resolver (Drive-backed
 * photos go through the /media proxy, never a Drive link).
 */
export async function listCardPhotoUrls(storyId: string): Promise<string[]> {
  const media = await getPublishedStoryMedia(storyId);
  const cover = coverOf(media);
  const ordered = cover
    ? [cover, ...media.filter((item) => item !== cover)]
    : media;
  return ordered
    .slice(0, CARD_PHOTO_LIMIT)
    .map((item) =>
      getImageUrl({
        id: item.media_id,
        storage_backend: item.storage_backend ?? "supabase",
        public_url: item.public_url,
      }),
    )
    .filter((url): url is string => Boolean(url));
}

/**
 * Cached under PUBLIC_STORIES_TAG, so it is cleared by the same
 * invalidateStoryListingsPublicCache() call that clears the card list itself
 * on publish, edit approval and takedown.
 */
export const listCardPhotoUrlsCached = unstable_cache(
  listCardPhotoUrls,
  ["public:card_photo_urls"],
  { tags: [PUBLIC_STORIES_TAG], revalidate: PUBLIC_REVALIDATE_SECONDS },
);

/**
 * Keyset-paginated. p_limit is clamped server-side regardless of what's
 * passed. Card-shaped rows include cover image path, regions, and tags in
 * the same query (Prompt 5) -- no per-card follow-up query.
 */
/**
 * Round B: list_published_stories() now also returns `cover_media_id`/
 * `cover_storage_backend` (round A review MUST-FIX 1) — additive cast,
 * same reasoning as PublishedStoryMediaRow above. `cover_image_path`'s
 * own type/value is completely untouched.
 */
export type PublishedStoryCardRow = Awaited<
  ReturnType<typeof listPublishedStoriesRaw>
>[number] & {
  cover_media_id?: string | null;
  cover_storage_backend?: "supabase" | "google_drive" | null;
  /**
   * The published revision's trip start date ("YYYY-MM-DD"), added by
   * 20261202122908 so the Stories tab can sort by trip date and trip month
   * like My Stories. Same additive cast as above until types are regenerated.
   */
  trip_start_date?: string | null;
};

async function listPublishedStoriesRaw(filter: PublishedStoriesFilter = {}) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("list_published_stories", {
    p_cursor_published_at: filter.cursorPublishedAt,
    p_cursor_id: filter.cursorId,
    p_limit: filter.limit,
    p_region_id: filter.regionId,
    p_destination_id: filter.destinationId,
    // p_work_type_id is deliberately never sent: the parameter still exists
    // on list_published_stories() (published revisions still carry work-type
    // rows) but nothing in the product filters by it any more.
    p_tag_id: filter.tagId,
    p_trip_year: filter.tripYear,
    p_contributor_id: filter.contributorId,
    p_cost_band: filter.costBand,
    p_has_reported_expense: filter.hasReportedExpense,
    p_exclude_story_id: filter.excludeStoryId,
    p_search: filter.search,
    p_country_slug: filter.countrySlug,
  });
  if (error) throw error;
  return data ?? [];
}

export async function listPublishedStories(
  filter: PublishedStoriesFilter = {},
): Promise<PublishedStoryCardRow[]> {
  return (await listPublishedStoriesRaw(filter)) as PublishedStoryCardRow[];
}

/**
 * For `/` and `/stories/[id]` (related stories) only -- the /stories index
 * keeps the uncached listPublishedStories() so a filter is always fresh.
 */
export const listPublishedStoriesCached = unstable_cache(
  listPublishedStories,
  ["public:list_published_stories"],
  { tags: [PUBLIC_STORIES_TAG], revalidate: PUBLIC_REVALIDATE_SECONDS },
);

/** A contributor's published stories — same RPC, contributorId filter. */
export async function listContributorPublishedStories(
  contributorId: string,
  filter: Omit<PublishedStoriesFilter, "contributorId"> = {},
) {
  return listPublishedStories({ ...filter, contributorId });
}

export type PublicContributorsFilter = {
  cursorDisplayName?: string;
  cursorId?: string;
  limit?: number;
  /**
   * Scopes the directory to one country (Rule 10/12, 20261116): only
   * contributors with a published story there, and their story count,
   * regions, years and tags from that country's stories alone. Every call
   * site passes it; omitted => every country.
   */
  countrySlug?: string;
};

/** Public contributor directory: public, named, at-least-one-published-story only. */
export async function listPublicContributors(
  filter: PublicContributorsFilter = {},
) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("list_public_contributors", {
    p_cursor_display_name: filter.cursorDisplayName,
    p_cursor_id: filter.cursorId,
    p_limit: filter.limit,
    p_country_slug: filter.countrySlug,
  });
  if (error) throw error;
  return data ?? [];
}

/**
 * `countrySlug` scopes the profile to one country: a contributor with no
 * published story there returns null (the profile 404s), and the facts
 * (story count, regions, years, tags) count only that country's stories.
 */
export async function getPublicContributor(slug: string, countrySlug?: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_public_contributor", {
    p_slug: slug,
    ...(countrySlug ? { p_country_slug: countrySlug } : {}),
  });
  if (error) throw error;
  return data?.[0] ?? null;
}

/** Per-request dedupe only, same rationale as getPublishedStoryBySlugDeduped. */
export const getPublicContributorDeduped = cache(getPublicContributor);

// --- Lookup tables, cookie-free variant ------------------------------------
//
// Same tables/rows lib/story/active-lookups.ts already reads (anon-readable
// where active = true) -- duplicated here rather than reused so the
// authoring UI's existing cookie-bound queries are untouched, and these
// public-page reads stay on the cookie-free client above.

// `slug` is carried alongside `name` so lib/i18n/vocab.ts can show the
// closed regions/destinations vocabulary in the visitor's language. Tags
// keep only their name: a tag is the contributor's own word and is never
// translated.
export type PublicRegion = {
  id: string;
  name: string;
  slug: string;
  name_zh_cn: string | null;
};
export type PublicDestination = {
  id: string;
  name: string;
  slug: string;
  regionId: string;
  name_zh_cn: string | null;
};
export type PublicTag = { id: string; name: string };

/**
 * Resolves a country slug to id, cookie-free (same lookup-table shape as
 * countries/regions/destinations/tags: anon-readable where `active = true`).
 * Returns null for an unknown/inactive slug rather than throwing.
 */
export async function getPublicCountryId(
  countrySlug: string,
): Promise<string | null> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("countries")
    .select("id")
    .eq("slug", countrySlug)
    .eq("active", true)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/**
 * `countrySlug` scopes the filter picker to one country's regions (the
 * /stories and /cn/stories filter bars must never offer the other
 * country's places, Rule 10/12). Omitted => every active region. An
 * unknown/inactive slug returns an empty list rather than widening to
 * "every region".
 */
export async function listPublicRegions(
  countrySlug?: string,
): Promise<PublicRegion[]> {
  const supabase = createPublicClient();
  let countryId: string | null = null;
  if (countrySlug) {
    countryId = await getPublicCountryId(countrySlug);
    if (!countryId) return [];
  }
  let query = supabase
    .from("regions")
    .select("id, name, slug, name_zh_cn")
    .eq("active", true);
  if (countryId) {
    query = query.eq("country_id", countryId);
  }
  const { data, error } = await query.order("name");
  if (error) throw error;
  return data ?? [];
}

/**
 * `regionIds` scopes destinations to a prior country-scoped
 * `listPublicRegions()` call, the same pattern as
 * lib/story/active-lookups.ts's listActiveDestinations() -- destinations
 * have no direct country_id of their own, only through region_id.
 */
export async function listPublicDestinations(
  regionIds?: readonly string[],
): Promise<PublicDestination[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("destinations")
    .select("id, name, slug, region_id, name_zh_cn")
    .eq("active", true);
  if (regionIds) {
    query = query.in("region_id", [...regionIds]);
  }
  const { data, error } = await query.order("name");
  if (error) throw error;
  return (data ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    slug: d.slug,
    regionId: d.region_id,
    name_zh_cn: d.name_zh_cn,
  }));
}

// No listPublicWorkTypes: tags are the only taxonomy offered on the public
// browse surface as of 2026-08-16 (every non-fixture work_types row is now
// inactive).

/**
 * One country's tags only (20261121100000): the /stories and /cn/stories
 * filter bars never offer the other country's tags. Unknown/inactive slug
 * => empty list, same as listPublicRegions().
 */
export async function listPublicTags(
  countrySlug: string,
): Promise<PublicTag[]> {
  const countryId = await getPublicCountryId(countrySlug);
  if (!countryId) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, name")
    .eq("active", true)
    .eq("country_id", countryId)
    .order("name");
  if (error) throw error;
  return data ?? [];
}
