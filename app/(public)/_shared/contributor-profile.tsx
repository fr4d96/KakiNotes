import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import {
  getPublicContributorDeduped,
  listCardPhotoUrlsCached,
  listContributorPublishedStories,
  type PublishedStoryCardRow,
} from "@/lib/story/public-queries";
import type { Locale } from "@/i18n/locales";
import { getPublishedContributorJourney } from "@/lib/story/journey-queries";
import type { CSSProperties } from "react";
import { StoryCard } from "@/components/story/story-card";
import { PersonalExperienceLabel } from "@/components/story/personal-experience-label";
import { ContributorProfileTabs } from "@/components/contributor/contributor-profile-tabs";
import { ProfileChips } from "@/components/contributor/profile-chips";
import { ProfileHero } from "@/components/contributor/profile-hero";
import { countryName } from "@/lib/countries";
import { formatCountryName } from "@/lib/i18n/format";
import { getCardCoverUrl } from "@/lib/story/image-url";
import {
  bannerCovers,
  contributorRegions,
  rankByFrequency,
  regionCounts,
  tagCounts,
  yearSpan,
} from "@/lib/story/contributor-profile-facts";
import {
  countryUrlPrefix,
  hasJourneyMap,
  type CountrySlug,
} from "@/lib/story/countries";

/**
 * One contributor's public profile within one country -- /contributors/<slug>
 * (NZ) and /cn/contributors/<slug> (China) both render this. Each country is
 * its own catalogue (Rule 10/12): the facts, the story count and the story
 * list come only from that country's published stories, and a contributor
 * with none there 404s. Countries with a journey map (New Zealand,
 * Malaysia) show Stories | Journey tabs, each tab reading that country's
 * pins only.
 *
 * Layout (2026-12-14 redesign): a hero of the contributor's own story
 * covers with the avatar over its edge, name, bio and a glance strip; the
 * places and topics as capped chip rows (most frequent first, "+N" for the
 * rest) so many stories never become a wall of tags; then the stories,
 * newest as a big pin and the rest in the compact grid.
 */

// No `export const revalidate` any more (it was 60) -- and deliberately no
// *Cached reader replacing it, for the same reason as
// app/(public)/stories/[id]/page.tsx: the export never engaged on this
// route either. The pre-i18n build already reported it as `Æ (Dynamic)`
// with an empty Revalidate column, so there is no window here to preserve
// and unstable_cache() would only ADD staleness -- a contributor who makes
// their profile private, or a story taken down from under their byline,
// must stop being listed NOW, not a minute from now (Engineering Rule 12).

export async function generateContributorProfileMetadata(
  country: CountrySlug,
  slug: string,
): Promise<Metadata> {
  const contributor = await getPublicContributorDeduped(slug, country);
  if (!contributor) return {};
  return {
    title: contributor.display_name,
    description: contributor.bio ?? undefined,
    alternates: {
      canonical: `${countryUrlPrefix(country)}/contributors/${contributor.public_slug}`,
    },
  };
}

/**
 * How many place and topic chips show before the "+N" pill. A contributor
 * with many stories easily reaches dozens of distinct tags; past these caps
 * the rest fold away (components/contributor/profile-chips.tsx).
 */
const PLACES_SHOWN = 4;
const TOPICS_SHOWN = 6;

export async function ContributorProfile({
  country,
  slug,
}: {
  country: CountrySlug;
  slug: string;
}) {
  const [contributor, locale] = await Promise.all([
    getPublicContributorDeduped(slug, country),
    getLocale(),
  ]);
  if (!contributor) notFound();

  const [stories, journey] = await Promise.all([
    listContributorPublishedStories(contributor.contributor_id, {
      limit: 24,
      countrySlug: country,
    }),
    // [] when the RPC is unavailable: the profile renders without the tab.
    // Only countries with a journey map ask for it, and only for their own pins.
    hasJourneyMap(country)
      ? getPublishedContributorJourney(contributor.contributor_id, country)
      : Promise.resolve([]),
  ]);

  // Each card swipes through its published photos, as on the home page and
  // the Stories tab. One cached read per card; a failed read keeps the cover.
  const cardPhotos = await Promise.all(
    stories.map((story) =>
      listCardPhotoUrlsCached(story.story_id).catch(() => [] as string[]),
    ),
  );

  const from = formatCountryName(
    contributor.home_country_code,
    locale,
    countryName(contributor.home_country_code),
  );

  return (
    <ContributorProfileView
      country={country}
      slug={contributor.public_slug ?? slug}
      locale={locale}
      contributor={contributor}
      from={from}
      stories={stories}
      cardPhotos={cardPhotos}
      covers={bannerCovers(stories.map((story) => getCardCoverUrl(story)))}
      showJourney={journey.length > 0}
    />
  );
}

/** The public fields of get_public_contributor() this page renders. */
export type ProfileContributor = {
  display_name: string;
  avatar_emoji: string | null;
  bio: string | null;
  published_story_count: number;
  regions: unknown;
  trip_years: number[] | null;
  tags: string[] | null;
};

/**
 * The profile itself, from data already read and already public. Split
 * from the loader above so it renders without a database (the loader's
 * tests, and dev-only layout checks with fictional fixtures).
 */
export function ContributorProfileView({
  country,
  slug,
  locale,
  contributor,
  from,
  stories,
  cardPhotos,
  covers,
  showJourney,
}: {
  country: CountrySlug;
  /** The contributor's public slug, for the Stories | Journey tabs. */
  slug: string;
  locale: Locale;
  contributor: ProfileContributor;
  from: string | null | undefined;
  stories: readonly PublishedStoryCardRow[];
  /** Per story, in the same order: its published photo URLs. */
  cardPhotos: readonly (string[] | undefined)[];
  /** Up to three public cover URLs for the banner (bannerCovers()). */
  covers: readonly string[];
  showJourney: boolean;
}) {
  const t = useTranslations("contributors");
  const storyCount = contributor.published_story_count;

  // The facts row (contributor_public_facts(), Rules 10/12) stays the only
  // source of WHICH places and topics show; the published cards only decide
  // their order -- most frequent first -- so the cap below keeps the ones
  // that describe this contributor best. Region names are localized
  // (lib/i18n/vocab.ts); tags stay as stored, they are the contributor's
  // own words.
  const places = rankByFrequency(
    contributorRegions(contributor.regions, locale),
    (region) => region.key,
    regionCounts(stories),
  ).map((region) => region.label);
  const topics = rankByFrequency(
    contributor.tags ?? [],
    (tag) => tag,
    tagCounts(stories),
  );
  const years = yearSpan(contributor.trip_years);

  const stats = [
    {
      label: t("statStories", { count: storyCount }),
      value: String(storyCount),
    },
    ...(places.length > 0
      ? [
          {
            label: t("statPlaces", { count: places.length }),
            value: String(places.length),
          },
        ]
      : []),
    ...(years
      ? [{ label: t("statYears", { count: years.count }), value: years.label }]
      : []),
  ];

  const basePath = `${countryUrlPrefix(country)}/stories`;
  const [featured, ...rest] = stories;
  const restPhotos = cardPhotos.slice(1);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 pb-12 sm:px-6 sm:pt-8 sm:pb-16">
      <div className="mx-auto max-w-3xl">
        <ProfileHero
          displayName={contributor.display_name}
          avatarEmoji={contributor.avatar_emoji}
          from={from}
          bio={contributor.bio}
          covers={covers}
          stats={stats}
        />

        {places.length > 0 || topics.length > 0 ? (
          <dl
            style={{ "--i": 5 } as CSSProperties}
            className="profile-rise mt-6 flex flex-col gap-4 px-1 sm:px-2"
          >
            <ProfileChips
              label={t("workedIn")}
              values={places}
              shown={PLACES_SHOWN}
              tone="place"
              moreLabel={(count) => t("morePlacesLabel", { count })}
            />
            <ProfileChips
              label={t("wroteAbout")}
              values={topics}
              shown={TOPICS_SHOWN}
              moreLabel={(count) => t("moreTopicsLabel", { count })}
            />
          </dl>
        ) : null}
      </div>

      <section aria-labelledby="profile-stories" className="mt-10 sm:mt-14">
        <ContributorProfileTabs
          slug={slug}
          active="stories"
          showJourney={showJourney}
          prefix={countryUrlPrefix(country)}
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h2
            id="profile-stories"
            className="text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl"
          >
            {t("publishedStories")}
          </h2>
          {/* Rule 17: these are one person's accounts, not advice. */}
          <PersonalExperienceLabel countrySlug={country} />
        </div>

        {/* The newest story leads as a big pin across the row (photo-first);
            the rest follow in the compact two-per-row grid the home page and
            the Stories tab use. Each pin rises in as it scrolls into view
            (profile-reveal; off under reduced motion). */}
        <div className="mt-5 grid grid-flow-row-dense grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {featured ? (
            <div className="profile-reveal col-span-2 sm:row-span-2">
              <StoryCard
                story={featured}
                photos={cardPhotos[0]}
                basePath={basePath}
              />
            </div>
          ) : null}
          {rest.map((story, index) => (
            <div key={story.story_id} className="profile-reveal">
              <StoryCard
                story={story}
                photos={restPhotos[index]}
                basePath={basePath}
                size="small"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
