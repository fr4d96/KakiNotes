import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  getPublishedStoryBySlugDeduped,
  listCardPhotoUrlsCached,
  getPublishedStoryMediaDeduped,
  getPublicContributorDeduped,
  coverOf,
  listPublishedStories,
} from "@/lib/story/public-queries";
import { isProContributor } from "@/lib/plans/pro-contributors";
import { StoryViewBeacon } from "@/components/plans/story-view-beacon";
import { getImageUrl } from "@/lib/story/image-url";
import { imageBlockMediaIds, storyContentText } from "@/lib/validation/story";
import { normalizeStoryContentJson } from "@/lib/story/legacy-content";
import { prefixedVocabName, vocabName } from "@/lib/i18n/vocab";
import type { Locale } from "@/i18n/locales";
import {
  ContentBlockRenderer,
  type ContentBlockMediaMap,
} from "@/components/story/content-block-renderer";
import Link from "next/link";
import { getPublishedContributorJourney } from "@/lib/story/journey-queries";
import { StoryGallery } from "@/components/story/story-gallery";
import { PartOfStory, SubStoryList } from "@/components/story/story-family";
import {
  getPublishedStoryFamilyDeduped,
  matchStoryFamilyCards,
} from "@/lib/story/story-folders";
import { StoryCard } from "@/components/story/story-card";
import { AttributionChip } from "@/components/story/attribution-chip";
import { pickRelatedStories } from "@/lib/story/related-stories";
import { PersonalExperienceLabel } from "@/components/story/personal-experience-label";
import { ReportStoryForm } from "@/components/story/report-story-form";
import {
  PublicExpenses,
  type PublicExpense,
} from "@/components/story/public-expenses";
import { revisionCurrency } from "@/lib/story/currency";
import {
  combineFamilyExpenses,
  storyTotal,
  type FamilyExpenseStory,
} from "@/lib/story/family-expenses";
import {
  formatTripRange,
  readingMinutes,
  tripDays,
} from "@/lib/story/story-glance";
import { formatMoneyCents } from "@/lib/i18n/format";
import { StoryGlance } from "@/components/story/story-glance";
import {
  StorySectionNav,
  type StorySectionId,
} from "@/components/story/story-section-nav";
import { ShareStoryButton } from "@/components/story/share-story-button";
import {
  countryUrlPrefix,
  hasJourneyMap,
  type CountrySlug,
} from "@/lib/story/countries";

// Shared by /stories/[id] (NZ) and /cn/stories/[id] (China), parameterized
// by `country` -- every data read below is scoped to it (Rule 10/12: a /cn
// reader must never reach an NZ story by slug, and vice versa;
// get_published_story()'s p_country_slug is what actually enforces that,
// not just this page not linking to it). See ../stories/page.tsx /
// ../cn/stories/page.tsx and the StoriesIndex shared component for the same
// pattern on the index route.
//
// No `export const revalidate` -- unchanged reasoning from before this
// split: this route never had a cacheable window (see the original
// comment history in git blame of app/(public)/stories/[id]/page.tsx).

/** Display labels ("destination, region"), in the visitor's language. */
function regionLabels(regions: unknown, locale: Locale): string[] {
  if (!Array.isArray(regions)) return [];
  return regions
    .map((entry) => {
      const region = prefixedVocabName(entry, "region", locale);
      if (!region) return null;
      const destination = prefixedVocabName(entry, "destination", locale);
      return destination ? `${destination}, ${region}` : region;
    })
    .filter((v): v is string => v !== null);
}

/** Tags shown before the "+N" pill; a single extra tag is just shown. */
const TAGS_SHOWN = 5;

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

/**
 * The expense breakdown, name-localized. get_published_story() emits each
 * entry as `{name, name_zh_cn, amount_nzd_cents, note}` (Json), so this
 * narrows defensively -- a malformed entry is dropped rather than rendered
 * as "undefined". PublicExpenses only knows about the plain `name` field, so
 * the Chinese pick happens here, before the data reaches it.
 */
function localizedExpenses(expenses: unknown, locale: Locale): PublicExpense[] {
  if (!Array.isArray(expenses)) return [];
  return expenses
    .map((entry): PublicExpense | null => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as {
        name?: unknown;
        name_zh_cn?: unknown;
        amount_nzd_cents?: unknown;
        note?: unknown;
      };
      if (
        typeof row.name !== "string" ||
        typeof row.amount_nzd_cents !== "number"
      ) {
        return null;
      }
      return {
        name: vocabName(
          {
            name: row.name,
            name_zh_cn:
              typeof row.name_zh_cn === "string" ? row.name_zh_cn : null,
          },
          locale,
        ),
        amount_nzd_cents: row.amount_nzd_cents,
        note: typeof row.note === "string" ? row.note : null,
      };
    })
    .filter((e): e is PublicExpense => e !== null);
}

function jsonLdScript(value: unknown) {
  // Never string-concatenate JSON-LD -- build from a controlled object and
  // escape "<" so a value containing "</script>" can't break out of the
  // script tag. This is metadata output, not rendered story body content,
  // but the same "never trust raw injected strings" discipline as
  // Engineering Rule 7 applies.
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function generateStoryDetailMetadata(
  country: CountrySlug,
  slug: string,
): Promise<Metadata> {
  const story = await getPublishedStoryBySlugDeduped(slug, country);
  if (!story) return {};

  // coverOf(), not `.find(is_cover)`: a story whose contributor never opened
  // the per-photo Details panel had no cover at all, so it shipped no
  // og:image and shared as a bare text card. See that helper for the rule,
  // which the SQL readers now share.
  //
  // Only ever published media: getPublishedStoryMediaDeduped() wraps
  // get_published_story_media(), which is scoped to the story's
  // published_revision_id specifically (Rule 10) -- a draft/pending Drive
  // (or supabase) photo can never appear in this list regardless of
  // backend, so it can never end up in an og:image either.
  const ogCoverMedia = coverOf(
    await getPublishedStoryMediaDeduped(story.story_id),
  );
  const coverUrl = ogCoverMedia
    ? getImageUrl({
        id: ogCoverMedia.media_id,
        storage_backend: ogCoverMedia.storage_backend ?? "supabase",
        public_url: ogCoverMedia.public_url,
      })
    : null;

  return {
    title: story.title,
    description: story.excerpt ?? undefined,
    alternates: {
      canonical: `${countryUrlPrefix(country)}/stories/${story.slug}`,
    },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      url: `${countryUrlPrefix(country)}/stories/${story.slug}`,
      title: story.title,
      description: story.excerpt ?? undefined,
      publishedTime: story.published_at,
      images: coverUrl ? [{ url: coverUrl }] : undefined,
    },
    twitter: {
      card: coverUrl ? "summary_large_image" : "summary",
      title: story.title,
      description: story.excerpt ?? undefined,
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export async function StoryDetail({
  country,
  slug,
}: {
  country: CountrySlug;
  slug: string;
}) {
  const [story, t, tCommon, tSections, locale] = await Promise.all([
    getPublishedStoryBySlugDeduped(slug, country),
    getTranslations("story"),
    getTranslations("common"),
    getTranslations("story.sections"),
    getLocale(),
  ]);
  if (!story) notFound();

  const [media, family, profileContributor] = await Promise.all([
    getPublishedStoryMediaDeduped(story.story_id),
    getPublishedStoryFamilyDeduped(story.story_id),
    // The contributor's public profile, for the sub story cards and the
    // "See this on ... journey" link (countries with a journey map only).
    story.contributor_slug
      ? getPublicContributorDeduped(story.contributor_slug, country)
      : Promise.resolve(null),
  ]);

  // The Pro badge sits beside the NAME, so only when the byline links to a
  // public profile (never beside "Anonymous"). Any failure means no badge.
  const isProContributorByline = profileContributor
    ? await isProContributor(profileContributor.contributor_id)
    : false;

  // Is this story a pin on its contributor's journey? Public pins only
  // (Rules 10-12); [] when the RPC is unavailable, so the story itself
  // always renders.
  let journeyContributor: typeof profileContributor = null;
  if (hasJourneyMap(country) && profileContributor) {
    const pins = await getPublishedContributorJourney(
      profileContributor.contributor_id,
      country,
    );
    if (pins.some((pin) => pin.slug === story.slug)) {
      journeyContributor = profileContributor;
    }
  }

  // Sub stories as full cards. A sub story always has the same contributor
  // as its main story, so one page of that contributor's published cards
  // covers it -- uncached, like every read on this page. The family read
  // decides WHICH stories show; the cards only add display fields.
  const subStoryContributor =
    family.subStories.length > 0 ? profileContributor : null;
  const subStoryCards = matchStoryFamilyCards(
    family.subStories,
    subStoryContributor
      ? await listPublishedStories({
          countrySlug: country,
          contributorId: subStoryContributor.contributor_id,
          limit: 50,
        })
      : [],
  );
  const subStoryIds = new Set(subStoryCards.cards.map((s) => s.story_id));

  // Sub stories with no card row -- always the case when the contributor
  // has no public profile, which used to leave every sub story on the
  // placeholder image. Look each one up by slug through the same
  // published-only reader as this page (so a story that isn't public
  // resolves to nothing), then take its cover from its published photos.
  const unmatchedSubStories = await Promise.all(
    subStoryCards.unmatched.map(async (link) => {
      try {
        const sub = await getPublishedStoryBySlugDeduped(link.slug, country);
        const photos = sub ? await listCardPhotoUrlsCached(sub.story_id) : [];
        if (sub) subStoryIds.add(sub.story_id);
        return { ...link, coverUrl: photos[0] ?? null };
      } catch {
        return { ...link, coverUrl: null };
      }
    }),
  );

  // The "Total Trip Cost" view: each sub story's own published row,
  // through the same published-only reader as this page (Rules 10-12) --
  // deduped per request, so the unmatched sub stories above cost nothing
  // extra. A sub story that fails to load is left out of the sum rather
  // than taking the page down.
  const mainExpenseStory: FamilyExpenseStory = {
    title: story.title,
    slug: story.slug,
    totalCents: story.total_expense_nzd_cents,
    tripStartDate: story.trip_start_date,
    tripEndDate: story.trip_end_date,
    expenses: localizedExpenses(story.expenses, locale),
    currency: revisionCurrency(story),
  };
  const subExpenseStories = (
    await Promise.all(
      family.subStories.map(
        async (link): Promise<FamilyExpenseStory | null> => {
          try {
            const sub = await getPublishedStoryBySlugDeduped(
              link.slug,
              country,
            );
            if (!sub) return null;
            return {
              title: sub.title,
              slug: sub.slug,
              totalCents: sub.total_expense_nzd_cents,
              tripStartDate: sub.trip_start_date,
              tripEndDate: sub.trip_end_date,
              expenses: localizedExpenses(sub.expenses, locale),
              currency: revisionCurrency(sub),
            };
          } catch {
            return null;
          }
        },
      ),
    )
  ).filter((s): s is FamilyExpenseStory => s !== null);
  const familyExpenses = combineFamilyExpenses(
    mainExpenseStory,
    subExpenseStories,
  );

  // Related stories: the country's newest published stories, ranked by
  // shared places and tags (lib/story/related-stories.ts) -- the story
  // itself and its sub stories (already shown as cards above) are left out
  // before picking, so they never leave a gap. 50 is the list RPC's
  // ceiling; the catalogue is far smaller today, so every story is a
  // candidate. Uncached, like every read on this page.
  const relatedWithoutSubStories = pickRelatedStories(
    story,
    await listPublishedStories({
      countrySlug: country,
      excludeStoryId: story.story_id,
      limit: 50,
    }),
    { limit: 3, excludeIds: new Set([story.story_id, ...subStoryIds]) },
  );

  const parsedContent = normalizeStoryContentJson(story.content_json);

  // Images placed inline (an "image" block referencing a mediaId) render
  // via ContentBlockRenderer's own media map; the trailing StoryGallery
  // only shows what's NOT already placed in the text, so nothing appears
  // twice (see components/story/content-block-renderer.tsx's
  // ContentBlockMediaMap comment and story-gallery.tsx's updated header).
  const inlineMediaIds = new Set(
    parsedContent ? imageBlockMediaIds(parsedContent) : [],
  );
  const contentMedia: ContentBlockMediaMap = {};
  for (const m of media) {
    const url = getImageUrl({
      id: m.media_id,
      storage_backend: m.storage_backend ?? "supabase",
      public_url: m.public_url,
    });
    if (url) {
      contentMedia[m.media_id] = {
        url,
        altText: m.alt_text,
        decorative: m.decorative,
      };
    }
  }
  const galleryMedia = media.filter((m) => !inlineMediaIds.has(m.media_id));

  const regions = regionLabels(story.regions, locale);

  // The share sheet's preview cover: the page's own published cover, resolved
  // exactly like the og:image in generateStoryDetailMetadata (published media
  // only -> getImageUrl(): the public bucket URL or the Drive proxy path,
  // never a signed or share link). null shows the placeholder.
  const shareCover = coverOf(media);
  const shareCoverUrl = shareCover
    ? getImageUrl({
        id: shareCover.media_id,
        storage_backend: shareCover.storage_backend ?? "supabase",
        public_url: shareCover.public_url,
      })
    : null;
  // The "at a glance" facts (components/story/story-glance.tsx).
  const tripRange = formatTripRange(
    story.trip_start_date,
    story.trip_end_date,
    locale,
  );
  const ownCostCents = storyTotal(mainExpenseStory);
  const glanceCostCents = ownCostCents ?? familyExpenses?.totalCents ?? null;
  const subStoryCount = subStoryCards.cards.length + unmatchedSubStories.length;

  const tagLabels = Array.from(
    new Set([...regions, ...stringList(story.tags)]),
  );

  // The section bar lists only what this page actually has, in page order.
  // No Photos tab: the photos sit directly under the bar, and the glance
  // strip's photo count jumps there; four tabs fit a 375px screen whole.
  const sections: StorySectionId[] = [
    "story",
    ...(glanceCostCents != null ? (["costs"] as const) : []),
    ...(subStoryCount > 0 ? (["sub-stories"] as const) : []),
    ...(relatedWithoutSubStories.length > 0 ? (["related"] as const) : []),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.title,
    description: story.excerpt ?? undefined,
    datePublished: story.published_at,
    // Untranslated on purpose: JSON-LD is machine-readable metadata for
    // search engines, not page copy, and "Anonymous" is its stable value.
    author: { "@type": "Person", name: story.attribution_value ?? "Anonymous" },
  };

  return (
    // pt-4 on a phone, like the other app screens: the top bar already sits
    // above, and py-12 left a 48px gap before the breadcrumb.
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-12 sm:px-6 sm:py-16">
      {/* Controlled JSON-LD only, see jsonLdScript() above -- never user content. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />

      <PartOfStory
        parent={family.parent}
        basePath={`${countryUrlPrefix(country)}/stories`}
      />

      <h1
        id="story-title"
        className="scroll-mt-20 text-3xl font-semibold tracking-tight sm:text-4xl"
      >
        {story.title}
      </h1>
      {story.excerpt ? (
        <p className="mt-3 text-lg text-foreground/70">{story.excerpt}</p>
      ) : null}

      {/* Byline and Share on one row: who wrote it, and the one action. */}
      <div className="mt-5 flex items-center justify-between gap-4">
        <AttributionChip
          name={story.attribution_value ?? tCommon("anonymous")}
          contributorSlug={story.contributor_slug}
          contributorBasePath={`${countryUrlPrefix(country)}/contributors`}
          avatarEmoji={story.contributor_avatar_emoji}
          isPro={isProContributorByline}
          tripYear={tripRange ? undefined : story.trip_year}
          destination={regions[0] ?? null}
        />
        <div className="shrink-0">
          <ShareStoryButton
            title={story.title}
            subtitle={[
              story.attribution_value ?? tCommon("anonymous"),
              regions[0],
            ]
              .filter(Boolean)
              .join(" · ")}
            path={`${countryUrlPrefix(country)}/stories/${story.slug}`}
            coverUrl={shareCoverUrl}
          />
        </div>
      </div>

      <StoryGlance
        tripRange={tripRange}
        tripDays={tripDays(story.trip_start_date, story.trip_end_date)}
        readingMinutes={
          parsedContent ? readingMinutes(storyContentText(parsedContent)) : null
        }
        cost={
          glanceCostCents != null
            ? formatMoneyCents(
                glanceCostCents,
                mainExpenseStory.currency,
                locale,
              )
            : null
        }
        photoCount={galleryMedia.length}
        subStoryCount={subStoryCount}
      />

      {/* Places and tags wrap: none hides off-screen behind a swipe
          (owner, 2026-11-27). Past TAGS_SHOWN, the rest wait behind a "+N"
          pill -- a native <details>, so no script -- and appear in place,
          in the same row, when it is opened. */}
      {tagLabels.length > 0 && (
        <ul className="group/tags mt-4 flex flex-wrap gap-1.5">
          {tagLabels.map((label, i) => (
            <li
              key={label}
              className={`rounded-full bg-tag-background px-2 py-0.5 text-xs text-tag-foreground ${
                i >= TAGS_SHOWN && tagLabels.length > TAGS_SHOWN + 1
                  ? "hidden group-has-[details[open]]/tags:block"
                  : ""
              }`}
            >
              {label}
            </li>
          ))}
          {tagLabels.length > TAGS_SHOWN + 1 && (
            <li className="order-last">
              <details>
                <summary
                  aria-label={t("moreTagsLabel", {
                    count: tagLabels.length - TAGS_SHOWN,
                  })}
                  className="press relative cursor-pointer list-none rounded-full border border-border-subtle px-2 py-0.5 text-xs font-semibold text-muted-foreground after:absolute after:-inset-2.5 after:content-[''] [&::-webkit-details-marker]:hidden"
                >
                  <span className="group-has-[details[open]]/tags:hidden">
                    {t("moreTags", { count: tagLabels.length - TAGS_SHOWN })}
                  </span>
                  <span className="hidden group-has-[details[open]]/tags:inline">
                    {t("fewerTags")}
                  </span>
                </summary>
              </details>
            </li>
          )}
        </ul>
      )}

      <StorySectionNav sections={sections} />

      {/* Photos lead (photo-first): the swipeable carousel right under the
          section bar, before the words. */}
      {galleryMedia.length > 0 ? (
        <section
          id="photos"
          aria-label={tSections("photos")}
          className="mt-6 scroll-mt-18"
        >
          <StoryGallery images={galleryMedia} />
        </section>
      ) : null}

      <div id="story" className="mt-8 scroll-mt-18">
        {parsedContent ? (
          <ContentBlockRenderer blocks={parsedContent} media={contentMedia} />
        ) : (
          <p className="text-destructive">{t("contentUnavailable")}</p>
        )}
      </div>

      {journeyContributor ? (
        <p className="mt-8">
          <Link
            href={`${countryUrlPrefix(country)}/contributors/${journeyContributor.public_slug}/journey`}
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t("seeOnJourney", { name: journeyContributor.display_name })}
          </Link>
        </p>
      ) : null}

      <PublicExpenses
        totalCents={mainExpenseStory.totalCents}
        tripStartDate={mainExpenseStory.tripStartDate}
        tripEndDate={mainExpenseStory.tripEndDate}
        expenses={mainExpenseStory.expenses}
        currency={mainExpenseStory.currency}
        combined={familyExpenses}
        basePath={`${countryUrlPrefix(country)}/stories`}
      />

      <SubStoryList
        cards={subStoryCards.cards}
        subStories={unmatchedSubStories}
        basePath={`${countryUrlPrefix(country)}/stories`}
      />

      {/* Engineering Rule 17's "personal experience, not advice" label, at
          the end of the story (owner decision 2026-11-15): the top of the
          page starts with the title, and the label is read where a reader
          finishes, right above the Report option. */}
      {/* The label and Report sit together as the story's closing note
          (2026-11-18: they used to be split by a hairline, with 40 / 48 /
          64px gaps around them that read as empty screen on a phone). The
          hairline now marks where the story ends and Related begins. */}
      <div className="mt-8 flex flex-col items-start gap-1">
        <PersonalExperienceLabel countrySlug={country} />
        <StoryViewBeacon storyId={story.story_id} />
        <ReportStoryForm storyId={story.story_id} storySlug={story.slug} />
      </div>

      {relatedWithoutSubStories.length > 0 ? (
        <section
          id="related"
          aria-labelledby="related-heading"
          className="mt-6 scroll-mt-18 border-t border-border-subtle pt-8"
        >
          <h2
            id="related-heading"
            className="text-xl font-semibold tracking-tight"
          >
            {t("relatedStories")}
          </h2>
          {/* Small cards in a row that swipes on a phone (edge to edge, the
              cut-off card is the hint), a grid from sm. One cover each, no
              photo swiping inside a swiping row. */}
          <ul className="nf-scroll-x -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0">
            {relatedWithoutSubStories.map((s) => (
              <li
                key={s.story_id}
                className="w-40 shrink-0 snap-start sm:w-auto"
              >
                <StoryCard
                  size="small"
                  story={s}
                  basePath={`${countryUrlPrefix(country)}/stories`}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
