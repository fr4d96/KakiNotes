import { cookies } from "next/headers";
import { CardSizeSwitch } from "@/components/story/card-size-switch";
import {
  CARD_SIZE_COOKIE,
  cardSizeFromCookieValue,
} from "@/lib/story/card-size";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import {
  listCardPhotoUrlsCached,
  listPublishedStories,
  listPublicRegions,
  listPublicDestinations,
  listPublicTags,
} from "@/lib/story/public-queries";
import { parseStorySearchParams } from "@/lib/validation/discovery";
import { StoriesCountrySelect } from "./stories-country-select";
import { FilterBar } from "@/components/story/filter-bar";
import { StoryCard } from "@/components/story/story-card";
import { StoriesSortControl } from "@/components/story/stories-sort";
import {
  DEFAULT_STORIES_SORT,
  parseStoriesSort,
  serializeStoriesSort,
  sortStories,
} from "@/lib/story/stories-sort";
import { vocabName, sortByLocalizedName } from "@/lib/i18n/vocab";
import { countryUrlPrefix, type CountrySlug } from "@/lib/story/countries";
import {
  costBandsOffered,
  countryCurrency,
} from "@/lib/story/country-currency";

/**
 * The /stories and /cn/stories pages share this one renderer, parameterized
 * by country, rather than being two copies of the same ~150 lines that
 * could silently drift apart. `countrySlug` is threaded into every data
 * read (list_published_stories' p_country_slug, and the region/destination
 * pickers), which is what keeps a /cn visitor from ever being offered an NZ
 * region or story and vice versa (Rule 10/12) -- this is not just a display
 * choice, the DB-level filter is what actually enforces it.
 */

export type SearchParams = Record<string, string | string[] | undefined>;

export async function StoriesIndex({
  country,
  searchParams,
}: {
  country: CountrySlug;
  searchParams: Promise<SearchParams>;
}) {
  const rawParams = await searchParams;
  const filters = parseStorySearchParams(rawParams);
  // Display order only: reorders the fetched page, never the query.
  const sort = parseStoriesSort(rawParams.sort);
  // Big or small cards, as this reader last chose (a per-device cookie).
  const cardSize = cardSizeFromCookieValue(
    (await cookies()).get(CARD_SIZE_COOKIE)?.value,
  );
  const [t, locale] = await Promise.all([
    getTranslations("stories"),
    getLocale(),
  ]);
  const basePath = `${countryUrlPrefix(country)}/stories`;

  const [regions, destinations, tags, currency] = await Promise.all([
    listPublicRegions(country),
    listPublicDestinations(),
    listPublicTags(country),
    countryCurrency(country),
  ]);
  // Cost bands only where they are labelled in the country's own currency
  // (NZ$, RM); a hand-typed ?costBand= elsewhere is dropped rather than
  // applied to amounts it can't describe.
  const showCostBands = costBandsOffered(currency);
  // Destinations scoped to the regions this country actually has, the same
  // "no direct country_id, inherit through region_id" shape as
  // lib/story/active-lookups.ts.
  const regionIdSet = new Set(regions.map((r) => r.id));
  const scopedDestinations = destinations.filter((d) =>
    regionIdSet.has(d.regionId),
  );

  let stories: Awaited<ReturnType<typeof listPublishedStories>> = [];
  let loadError = false;
  try {
    stories = await listPublishedStories({
      countrySlug: country,
      regionId: filters.region,
      destinationId: filters.destination,
      tagId: filters.tag,
      tripYear: filters.tripYear,
      costBand: showCostBands ? filters.costBand : undefined,
      hasReportedExpense: filters.hasReportedExpense,
      search: filters.q,
      cursorPublishedAt: filters.cursorPublishedAt,
      cursorId: filters.cursorId,
      limit: 20,
    });
  } catch {
    loadError = true;
  }

  // The cursor below always comes from the fetched (newest-first) order;
  // `shown` is the same page reordered for display.
  const fetched = stories;
  const shown = sortStories(stories, sort, locale);

  // Each card swipes through its published photos, like the home page's.
  // One cached read per card; a card whose read fails keeps its cover.
  const cardPhotos = await Promise.all(
    shown.map((story) =>
      listCardPhotoUrlsCached(story.story_id).catch(() => [] as string[]),
    ),
  );

  const last = fetched[fetched.length - 1];
  const nextPageParams = new URLSearchParams();
  for (const [key, value] of Object.entries(rawParams)) {
    if (
      typeof value === "string" &&
      key !== "cursorPublishedAt" &&
      key !== "cursorId"
    ) {
      nextPageParams.set(key, value);
    }
  }
  if (last) {
    nextPageParams.set("cursorPublishedAt", last.published_at);
    nextPageParams.set("cursorId", last.story_id);
  }
  const hasNextPage = stories.length === 20;

  const sortedRegions = sortByLocalizedName(regions, locale);
  const sortedDestinations = sortByLocalizedName(scopedDestinations, locale);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight max-md:sr-only sm:text-4xl">
          {t("title")}
        </h1>
      </div>

      <div className="mt-0 md:mt-8">
        <FilterBar
          regions={sortedRegions.map((r) => ({
            id: r.id,
            name: vocabName(r, locale),
          }))}
          destinations={sortedDestinations.map((d) => ({
            id: d.id,
            name: vocabName(d, locale),
            regionId: d.regionId,
          }))}
          tags={tags}
          current={filters}
          sort={
            serializeStoriesSort(sort) ===
            serializeStoriesSort(DEFAULT_STORIES_SORT)
              ? undefined
              : serializeStoriesSort(sort)
          }
          showCostBands={showCostBands}
          costBandCurrency={currency === "MYR" ? "MYR" : "NZD"}
          trailing={
            stories.length > 0 ? (
              <div className="flex items-center gap-2">
                {stories.length > 1 ? <StoriesSortControl sort={sort} /> : null}
                <CardSizeSwitch size={cardSize} />
              </div>
            ) : null
          }
        />
      </div>

      {/* No count line here, so its own right-aligned row under the filters
          (keeps the filter and sort controls their full width on a phone). */}
      <div className="mt-2 flex justify-end">
        <StoriesCountrySelect current={country} />
      </div>

      <div className="mt-4" aria-live="polite">
        {loadError ? (
          <p className="rounded-md border border-border-subtle bg-surface-muted p-6 text-sm text-foreground/70">
            {t("loadError")}
          </p>
        ) : stories.length === 0 ? (
          <p className="rounded-md border border-border-subtle bg-surface-muted p-6 text-sm text-foreground/70">
            {t("noMatches")}
          </p>
        ) : (
          <div
            key={`${cardSize}-${serializeStoriesSort(sort)}-${shown[0]?.story_id}`}
            className={`nf-stagger ${
              cardSize === "small"
                ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
                : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {shown.map((story, index) => (
              <StoryCard
                key={story.story_id}
                story={story}
                basePath={basePath}
                photos={cardPhotos[index]}
                size={cardSize}
              />
            ))}
          </div>
        )}
      </div>

      {hasNextPage ? (
        <div className="mt-10 flex justify-center">
          <Link
            href={`${basePath}?${nextPageParams.toString()}`}
            className="rounded-md border border-border-subtle px-4 py-2 text-sm font-medium hover:bg-surface-muted"
          >
            {t("loadMore")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
