"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BackLink } from "@/components/back-link";
import { CountrySelect } from "@/components/story/country-select";
import {
  COUNTRY_FLAGS,
  COUNTRY_SLUGS,
  DEFAULT_COUNTRY_SLUG,
  countryMessageSegment,
  type CountrySlug,
} from "@/lib/story/countries";
import { setStoryParentAction } from "./actions";
import { useToast } from "@/components/ui/toast";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useIsPhone } from "@/components/ui/use-is-phone";
import { StoryCoverThumbnail } from "../story-cover-thumbnail";
import { LazyMount } from "../lazy-mount";
import { ChevronIcon, PlusIcon, StorySearchIcon } from "@/components/icons";
import type { StoryFolderEntry } from "@/lib/story/story-folders";
import { sortByLastUpdated } from "@/lib/story/folder-sort";
import { isLocale, type Locale } from "@/i18n/locales";
import { destinationNames } from "@/lib/story/card-fields";
import { tripDays } from "@/lib/story/story-glance";
import {
  formatTripMonths,
  formatTripSpan,
  groupTripsByYear,
  sortStopsByDate,
  sortTripsNewestFirst,
  stopDateLabel,
  tripSpan,
} from "@/lib/story/trip-timeline";

/** Past this many candidates the picker grows a search box. */
const SEARCH_THRESHOLD = 6;
/** Past this many trips the page grows a "find a trip" box. */
const TRIP_SEARCH_THRESHOLD = 4;
/** A trip with more stops than this shows the first few, then "Show more". */
const FOLD_AFTER = 4;
/** How many stops a folded trip shows. */
const FOLDED_STOPS = 3;

/**
 * A story as this view gets it: the folder entry plus the story's country
 * (the page passes every story's own, `country_slug` defaulting to New
 * Zealand; a missing value reads as the default).
 */
export type TripStory = StoryFolderEntry & { country?: CountrySlug };

const countryOf = (s: TripStory): CountrySlug =>
  s.country ?? DEFAULT_COUNTRY_SLUG;

/**
 * Trips (story folders, supabase/migrations/20261021085920_story_folders.sql).
 * One level only: a published main story groups published sub stories under
 * it. Called "Folders" until 2026-12-02; the data model, the route
 * (/my-stories/map) and the i18n namespace (storyFolders) keep the old name so
 * links and bookmarks keep working.
 *
 * Redesigned 2026-12-14 as a timeline, without the journey map:
 * - Trips run newest first, ONE YEAR AT A TIME: a row of year chips
 *   ("All · 13", "2026 · 4", "2025 · 7", "No dates · 2") filters the list
 *   to the year each trip ended. The page opens on All (owner decision
 *   2026-12-14); a year chip shortens a long history to a short list. A
 *   search looks through every year.
 * - ONE trip is open at a time, the newest to begin with: its main story's
 *   cover, title and the whole trip's dates ("2–28 Nov 2026 · 27 days ·
 *   4 stops"), then its sub stories down a vertical line in the order they
 *   happened (each story's own trip dates; undated last), each stop with
 *   its dates, a small cover, its full title and where it was. Long trips
 *   fold after a few stops.
 * - Every other trip is a compact row (small cover, title, "Jul 2026 ·
 *   3 days · 4 stops"); tapping it opens that trip and closes the open one,
 *   so a year stays a short list. A search opens every trip it matches.
 * - One action per trip, "Edit stories", opening the picker at step two,
 *   where ticking adds and unticking removes.
 * - The per-trip journey map (and pinning stories on it) is gone; the old
 *   /my-stories/journey/<id> address forwards here.
 * - Every title still wraps in full; nothing here truncates a title.
 *
 * Photos: every cover is a short-lived signed URL. StoryCoverThumbnail now
 * asks for them through the batched preview-url-client (one Server Action
 * for a whole screen, not one per photo in a row) and loads the small card
 * copy, and covers below the fold mount only as they near the view
 * (LazyMount).
 *
 * The picker is unchanged in what it may offer: tap the main story, then
 * tick its sub stories. On a phone it is a BottomSheet; from md up it sits
 * inline under the button (components/ui/use-is-phone.ts).
 *
 * A country filter (shared CountrySelect, state only, default "all")
 * sits under the counts when the stories span 2+ countries. It is display
 * only: it narrows the trips and loose stories listed, and the picker
 * offers only sub stories from the SAME country as the main story, whatever
 * the filter says (set_story_parent() has no country rule of its own).
 *
 * Every filing calls setStoryParentAction, one story at a time, which
 * re-derives ownership and eligibility server-side (Engineering Rule 2) --
 * the eligibility filters here only keep impossible choices out of the list.
 */
export function StoryFoldersView({
  stories: initialStories,
}: {
  stories: TripStory[];
}) {
  const t = useTranslations("storyFolders");
  const tCountry = useTranslations("countryContent");
  const router = useRouter();
  const { showToast } = useToast();
  const isPhone = useIsPhone();
  const locale = useLocale();
  const [stories, setStories] = useState(initialStories);
  const [unfolded, setUnfolded] = useState<Set<string>>(new Set());
  // The one open trip: undefined = not chosen yet (the newest is open),
  // null = the contributor closed it, so every trip is a row.
  const [openTripId, setOpenTripId] = useState<string | null | undefined>(
    undefined,
  );
  // After a tap swaps a row for its card (or back), focus follows to the
  // new element so keyboard and VoiceOver users aren't dropped to <body>.
  const [focusRequest, setFocusRequest] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [tripQuery, setTripQuery] = useState("");
  // Which year's trips are listed: "all" (the default), a year ("2026"),
  // or "undated".
  const [yearFilter, setYearFilter] = useState("all");
  // null = picker closed; mainId null = step one (pick the main story).
  const [picker, setPicker] = useState<{ mainId: string | null } | null>(null);
  // Display-only country filter; "all" until chosen.
  const [countryFilter, setCountryFilter] = useState<CountrySlug | "all">(
    "all",
  );

  const countryCounts = COUNTRY_SLUGS.map(
    (slug) =>
      [slug, stories.filter((s) => countryOf(s) === slug).length] as const,
  ).filter(([, count]) => count > 0);
  const multiCountry = countryCounts.length > 1;
  const activeCountry =
    multiCountry && countryCounts.some(([slug]) => slug === countryFilter)
      ? countryFilter
      : "all";
  const scoped =
    activeCountry === "all"
      ? stories
      : stories.filter((s) => countryOf(s) === activeCountry);

  const byId = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);
  const childrenOf = useMemo(() => {
    const map = new Map<string, TripStory[]>();
    for (const s of stories) {
      if (!s.parentStoryId) continue;
      const list = map.get(s.parentStoryId) ?? [];
      list.push(s);
      map.set(s.parentStoryId, list);
    }
    for (const [id, list] of map) map.set(id, sortStopsByDate(list));
    return map;
  }, [stories]);
  const subCount = (id: string) => childrenOf.get(id)?.length ?? 0;

  const trips = sortTripsNewestFirst(
    scoped.filter((s) => subCount(s.id) > 0),
    (trip) => tripSpan([trip, ...(childrenOf.get(trip.id) ?? [])]),
  );
  const filedCount = scoped.filter(
    (s) => s.parentStoryId && byId.has(s.parentStoryId),
  ).length;
  // Published, in no trip, heading none: one tap from starting a trip.
  const loose = sortByLastUpdated(
    scoped.filter(
      (s) => s.linkable && !s.parentStoryId && subCount(s.id) === 0,
    ),
    locale,
  );
  const draftCount = scoped.filter(
    (s) => !s.linkable && !s.parentStoryId && subCount(s.id) === 0,
  ).length;

  const needle = tripQuery.trim().toLowerCase();
  const matches = (s: StoryFolderEntry) =>
    (s.title ?? s.slug).toLowerCase().includes(needle);
  const shownTrips = needle
    ? trips.filter(
        (trip) =>
          matches(trip) || (childrenOf.get(trip.id) ?? []).some(matches),
      )
    : trips;

  const spanOf = (trip: StoryFolderEntry) =>
    tripSpan([trip, ...(childrenOf.get(trip.id) ?? [])]);
  const yearKey = (trip: StoryFolderEntry) =>
    spanOf(trip)?.end.slice(0, 4) ?? "undated";
  const years = groupTripsByYear(trips, spanOf).map((g) => ({
    key: g.year ?? "undated",
    label: g.year ?? t("undatedGroup"),
    count: g.trips.length,
  }));
  // Chips only when there is more than one year to choose between; a
  // search always looks through every year.
  const showYears = years.length > 1;
  const activeYear = needle || !showYears ? "all" : yearFilter;
  const listedTrips =
    activeYear === "all"
      ? shownTrips
      : shownTrips.filter((trip) => yearKey(trip) === activeYear);
  const openId =
    openTripId === undefined ? (listedTrips[0]?.id ?? null) : openTripId;

  function pickYear(key: string) {
    setYearFilter(key);
    setTripQuery("");
    // The newest trip of the year just picked opens.
    setOpenTripId(undefined);
  }

  function selectCountry(next: CountrySlug | "all") {
    setCountryFilter(next);
    // A year or open trip from the old list may not exist in the new one.
    setYearFilter("all");
    setOpenTripId(undefined);
  }

  function toggleTrip(id: string) {
    setOpenTripId(openId === id ? null : id);
    setFocusRequest(id);
  }

  function unfold(id: string) {
    setUnfolded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /**
   * Applies the picker's ticks: `addIds` are filed under the main story,
   * `removeIds` (its sub stories the contributor unticked) are taken out.
   */
  async function saveFolder(
    mainId: string,
    addIds: string[],
    removeIds: string[],
  ) {
    const main = byId.get(mainId);
    if (!main || addIds.length + removeIds.length === 0) return;
    const changes = new Map<string, string | null>([
      ...addIds.map((id) => [id, mainId] as const),
      ...removeIds.map((id) => [id, null] as const),
    ]);
    const previous = new Map(
      [...changes.keys()].map((id) => [
        id,
        byId.get(id)?.parentStoryId ?? null,
      ]),
    );

    setPending(true);
    // Optimistic: show the trip as saved straight away.
    setStories((prev) =>
      prev.map((s) =>
        changes.has(s.id) ? { ...s, parentStoryId: changes.get(s.id)! } : s,
      ),
    );
    setPicker(null);
    // The trip just saved is the one the contributor wants to see, whatever
    // year it now falls in.
    setOpenTripId(mainId);
    setYearFilter("all");
    setFocusRequest(mainId);

    const failed: string[] = [];
    let firstError: string | null = null;
    // One at a time: each call is its own checked, logged mutation, and
    // their cache invalidations don't race.
    for (const [id, parentId] of changes) {
      const result = await setStoryParentAction(id, parentId, previous.get(id));
      if (!result.ok) {
        failed.push(id);
        firstError ??= result.error;
      }
    }

    setPending(false);
    if (failed.length > 0) {
      setStories((prev) =>
        prev.map((s) =>
          failed.includes(s.id)
            ? { ...s, parentStoryId: previous.get(s.id) ?? null }
            : s,
        ),
      );
      showToast(firstError ?? "", "error");
    }
    if (failed.length < changes.size) {
      const finalCount = stories.filter((s) =>
        changes.has(s.id) && !failed.includes(s.id)
          ? changes.get(s.id) === mainId
          : s.parentStoryId === mainId,
      ).length;
      showToast(
        t("toasts.saved", { count: finalCount, parent: main.title ?? "" }),
      );
      router.refresh();
    }
  }

  if (stories.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl min-w-0 px-4 pt-4 pb-12 sm:px-6 sm:py-16">
        <StoryFoldersHeader />
        <EmptyIllustration />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      </div>
    );
  }

  const pickerTitle = picker?.mainId
    ? t("picker.subTitle")
    : t("picker.mainTitle");
  const pickerBody = picker ? (
    <FolderPicker
      key={picker.mainId ?? "main"}
      stories={stories}
      countryFilter={activeCountry}
      mainId={picker.mainId}
      subCount={subCount}
      byId={byId}
      onPickMain={(id) => setPicker({ mainId: id })}
      onBack={() => setPicker({ mainId: null })}
      onCancel={() => setPicker(null)}
      onSave={saveFolder}
      pending={pending}
      inSheet={isPhone}
    />
  ) : null;

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 px-4 pt-4 pb-12 sm:px-6 sm:py-16">
      <StoryFoldersHeader />
      {/* The explainer only while there is nothing to explain by example;
          once trips exist, the timelines say it better. */}
      {trips.length === 0 ? (
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          {t("intro")}
        </p>
      ) : null}

      {/* One compact row: the counts, then the one action. */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <ul className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
          <li>{t("stats.trips", { count: trips.length })}</li>
          <li aria-hidden="true">·</li>
          <li>{t("stats.filed", { count: filedCount })}</li>
          {loose.length > 0 ? (
            <>
              <li aria-hidden="true">·</li>
              <li className="font-semibold text-accent">
                {t("stats.loose", { count: loose.length })}
              </li>
            </>
          ) : null}
        </ul>
        <button
          type="button"
          onClick={() => setPicker({ mainId: null })}
          aria-expanded={!isPhone ? picker !== null : undefined}
          className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground"
        >
          <PlusIcon className="h-4 w-4" />
          {t("newTrip")}
        </button>
      </div>

      {multiCountry ? (
        // Its own right-aligned line, so the counts and "New trip" above
        // and the year chips below keep their room on a 402px phone.
        <div className="mt-1 flex justify-end">
          <CountrySelect
            id="trips-country"
            label={t("countrySelectLabel")}
            value={activeCountry}
            onChange={selectCountry}
            allOption={{ label: t("allCountries") }}
            options={countryCounts.map(([slug]) => ({
              value: slug,
              flag: COUNTRY_FLAGS[slug],
              name: tCountry(`${countryMessageSegment(slug)}.name`),
            }))}
          />
        </div>
      ) : null}

      {isPhone ? (
        <BottomSheet
          open={picker !== null}
          onClose={() => setPicker(null)}
          title={pickerTitle}
        >
          {pickerBody}
        </BottomSheet>
      ) : pickerBody ? (
        <div className="mt-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-sm motion-safe:animate-[vt-in-rise_220ms_ease-out]">
          <h2 className="text-lg font-bold">{pickerTitle}</h2>
          {pickerBody}
        </div>
      ) : null}

      {/* No visible heading (owner, 2026-12-15): the tab is already called
          Trips. Screen readers still hear the section's name. */}
      <section className="mt-4" aria-label={t("yourTrips")}>
        {trips.length > TRIP_SEARCH_THRESHOLD ? (
          <label className="relative block">
            <span className="sr-only">{t("search.label")}</span>
            <StorySearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-foreground/50" />
            <input
              type="search"
              value={tripQuery}
              onChange={(event) => setTripQuery(event.target.value)}
              placeholder={t("search.label")}
              className="min-h-11 w-full rounded-full border border-border-subtle bg-surface py-2 pr-4 pl-10 text-base"
            />
          </label>
        ) : null}

        {showYears ? (
          // One line however many years: it scrolls sideways on a phone.
          <div
            role="group"
            aria-label={t("years.label")}
            className="nf-scroll-x -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6"
          >
            {[
              { key: "all", label: t("years.all"), count: trips.length },
              ...years,
            ].map((year) => {
              const active = activeYear === year.key;
              return (
                <button
                  key={year.key}
                  type="button"
                  aria-pressed={active}
                  aria-label={t("years.chip", {
                    label: year.label,
                    count: year.count,
                  })}
                  onClick={() => pickYear(year.key)}
                  className={`press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "border border-border-subtle bg-surface text-foreground/80 hover:border-accent/50"
                  }`}
                >
                  {year.label}
                  <span
                    aria-hidden="true"
                    className={`text-xs tabular-nums ${active ? "opacity-70" : "text-muted-foreground"}`}
                  >
                    {year.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {trips.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-border-subtle p-6 text-center">
            <EmptyIllustration small />
            <p className="mt-3 text-sm text-pretty text-muted-foreground">
              {t("noTrips")}
            </p>
          </div>
        ) : shownTrips.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground" role="status">
            {t("search.noMatches", { query: tripQuery.trim() })}
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {listedTrips.map((trip) => (
              <TripItem
                key={trip.id}
                trip={trip}
                stops={childrenOf.get(trip.id) ?? []}
                locale={isLocale(locale) ? locale : "en"}
                open={needle !== "" || trip.id === openId}
                canClose={needle === ""}
                onToggle={() => toggleTrip(trip.id)}
                focusRequested={focusRequest === trip.id}
                onFocused={() => setFocusRequest(null)}
                unfolded={unfolded.has(trip.id) || needle !== ""}
                onUnfold={() => unfold(trip.id)}
                onEdit={() => setPicker({ mainId: trip.id })}
                pending={pending}
                eager={trip.id === listedTrips[0]?.id}
              />
            ))}
          </ul>
        )}
      </section>

      {loose.length > 0 ? (
        <section className="mt-10" aria-labelledby="loose-heading">
          <h2 id="loose-heading" className="text-xl font-bold">
            {t("loose.title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("loose.hint")}
          </p>
          {/* A sideways strip on a phone (the page stays short), a wrapping
              grid from sm up. Cards size to their full title. */}
          <ul className="nf-scroll-x -mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 md:grid-cols-4">
            {loose.map((story) => (
              <li key={story.id} className="w-36 shrink-0 snap-start sm:w-auto">
                <button
                  type="button"
                  onClick={() => setPicker({ mainId: story.id })}
                  aria-label={t("loose.start", { title: story.title ?? "" })}
                  className="press group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface text-left transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span
                    aria-hidden="true"
                    className="relative block aspect-[4/3] w-full bg-surface-muted"
                  >
                    <LazyMount>
                      <StoryCoverThumbnail
                        mediaId={story.coverMediaId ?? null}
                        altText={null}
                        fallbackSizes="160px"
                      />
                    </LazyMount>
                    <span className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md transition-transform group-hover:scale-110">
                      <PlusIcon className="h-4 w-4" />
                    </span>
                  </span>
                  <span className="block p-3 text-sm leading-snug font-semibold break-words text-pretty">
                    {story.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {draftCount > 0 ? (
        <p className="mt-8 text-xs text-muted-foreground">
          {t("draftsNote", { count: draftCount })}
        </p>
      ) : null}
    </div>
  );
}

function StoryFoldersHeader() {
  const t = useTranslations("storyFolders");
  return (
    <div className="flex items-center gap-3">
      <BackLink />
      <h1 className="journiq-heading text-[2rem] max-md:sr-only">
        {t("title")}
      </h1>
    </div>
  );
}

/** A little dotted route between three stops: the page's empty state. */
function EmptyIllustration({ small = false }: { small?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 64"
      className={`mx-auto text-accent ${small ? "mt-1 h-10" : "mt-10 h-16"}`}
      fill="none"
    >
      <path
        d="M20 44 C 50 8, 70 60, 80 32 S 120 8, 140 30"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="2 7"
        strokeLinecap="round"
        opacity="0.55"
      />
      {[
        [20, 44],
        [80, 32],
        [140, 30],
      ].map(([cx, cy]) => (
        <circle
          key={cx}
          cx={cx}
          cy={cy}
          r="6"
          fill="currentColor"
          stroke="var(--background)"
          strokeWidth="3"
        />
      ))}
    </svg>
  );
}

/**
 * One trip: open, the main story's cover, full title and the whole trip's
 * dates (a link to the main story), its sub stories down a vertical line in
 * the order they happened, then "Close" and "Edit stories"; closed, a
 * compact row that opens it.
 */
function TripItem({
  trip,
  stops,
  locale,
  open,
  canClose,
  onToggle,
  focusRequested,
  onFocused,
  unfolded,
  onUnfold,
  onEdit,
  pending,
  eager,
}: {
  trip: StoryFolderEntry;
  stops: StoryFolderEntry[];
  locale: Locale;
  open: boolean;
  /** False while a search holds every match open. */
  canClose: boolean;
  onToggle: () => void;
  /** This trip was just opened or closed: take focus, scroll into view. */
  focusRequested: boolean;
  onFocused: () => void;
  unfolded: boolean;
  onUnfold: () => void;
  onEdit: () => void;
  pending: boolean;
  /** The newest trip: its cover loads straight away. */
  eager: boolean;
}) {
  const t = useTranslations("storyFolders");
  const listId = useId();
  const itemRef = useRef<HTMLLIElement>(null);
  const focusRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const title = trip.title ?? "";
  const span = tripSpan([trip, ...stops]);
  const spanDates = span ? formatTripSpan(span.start, span.end, locale) : null;
  const spanDays = span ? tripDays(span.start, span.end) : null;
  const folds = stops.length > FOLD_AFTER;
  const shown = folds && !unfolded ? stops.slice(0, FOLDED_STOPS) : stops;
  const hidden = stops.length - shown.length;

  // Opening one trip closes another above it, so the page shifts: bring
  // this one's top into view, and move focus to it (the row or card that
  // was tapped no longer exists).
  useEffect(() => {
    if (!focusRequested) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    itemRef.current?.scrollIntoView?.({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
    focusRef.current?.focus({ preventScroll: true });
    onFocused();
  }, [focusRequested, onFocused]);

  const meta = (
    <>
      {spanDays && spanDays > 1 ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{t("trip.days", { count: spanDays })}</span>
        </>
      ) : null}
      <span aria-hidden="true">·</span>
      <span>{t("trip.stops", { count: stops.length })}</span>
      {trip.lifecycleStatus !== "published" ? (
        <>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-destructive">
            {t("trip.unpublished")}
          </span>
        </>
      ) : null}
    </>
  );

  if (!open) {
    return (
      <li
        ref={itemRef}
        className="scroll-mt-[calc(76px+env(safe-area-inset-top)+0.75rem)]"
      >
        <button
          ref={focusRef}
          type="button"
          aria-expanded={false}
          onClick={onToggle}
          className="press flex min-h-[4.5rem] w-full items-center gap-3 rounded-2xl border border-border-subtle bg-surface p-2 text-left shadow-sm transition-colors hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span
            aria-hidden="true"
            className="relative block aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted"
          >
            <LazyMount>
              <StoryCoverThumbnail
                mediaId={trip.coverMediaId ?? null}
                altText={null}
                fallbackSizes="64px"
              />
            </LazyMount>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9375rem] leading-snug font-bold break-words text-pretty">
              {title}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground/75">
                {span
                  ? formatTripMonths(span.start, span.end, locale)
                  : t("trip.noDates")}
              </span>
              {meta}
            </span>
          </span>
          <ChevronIcon
            aria-hidden="true"
            className="mr-1 h-4 w-4 shrink-0 rotate-90 text-muted-foreground"
          />
        </button>
      </li>
    );
  }

  const cover = (
    <StoryCoverThumbnail
      mediaId={trip.coverMediaId ?? null}
      altText={null}
      fallbackSizes="(min-width: 768px) 720px, 100vw"
    />
  );

  return (
    <li
      ref={itemRef}
      className="scroll-mt-[calc(76px+env(safe-area-inset-top)+0.75rem)] overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-sm motion-safe:animate-[vt-in-rise_220ms_ease-out]"
    >
      <Link
        ref={focusRef}
        href={storyHref(trip)}
        aria-label={t("trip.openMainStory", { title })}
        className="group block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <span
          aria-hidden="true"
          className="relative block aspect-[3/1] w-full overflow-hidden bg-surface-muted"
        >
          <span className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none">
            {eager ? cover : <LazyMount>{cover}</LazyMount>}
          </span>
        </span>
        <span className="block px-4 pt-3">
          <span className="block text-lg leading-snug font-bold break-words text-balance">
            {title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
            {spanDates ? (
              <span className="font-semibold text-foreground/80">
                {spanDates}
              </span>
            ) : (
              <span>{t("trip.noDates")}</span>
            )}
            {meta}
          </span>
        </span>
      </Link>

      {/* The timeline. The line runs through every dot; each stop's dates
          sit above its title, the way a travel diary is read. */}
      <ol
        id={listId}
        aria-label={t("trip.timelineOf", { title })}
        className="relative mt-3 px-4"
      >
        {shown.map((stop, i) => (
          <TimelineStop
            key={stop.id}
            stop={stop}
            locale={locale}
            last={i === shown.length - 1}
          />
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-2 px-3 pt-2 pb-3">
        {canClose ? (
          <button
            type="button"
            aria-expanded={true}
            aria-controls={listId}
            aria-label={t("trip.closeTrip", { title })}
            onClick={onToggle}
            className="press inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-foreground/80 hover:bg-surface-muted"
          >
            <ChevronIcon className="h-4 w-4 -rotate-90" />
            {t("trip.close")}
          </button>
        ) : null}
        {folds ? (
          <button
            type="button"
            aria-expanded={unfolded}
            aria-controls={listId}
            onClick={onUnfold}
            className="press inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-accent hover:bg-accent/10"
          >
            {unfolded
              ? t("trip.showFewer")
              : t("trip.showMore", { count: hidden })}
            <ChevronIcon
              className={`h-4 w-4 transition-transform duration-200 ${unfolded ? "-rotate-90" : "rotate-90"}`}
            />
          </button>
        ) : null}
        {trip.linkable ? (
          <button
            type="button"
            onClick={onEdit}
            disabled={pending}
            aria-label={t("trip.editStoriesOf", { title })}
            className="press ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border-subtle px-4 text-sm font-semibold disabled:opacity-50"
          >
            <PlusIcon className="h-4 w-4" />
            {t("trip.editStories")}
          </button>
        ) : null}
      </div>
    </li>
  );
}

/** One stop on a trip's timeline: dot, dates, cover, title, places. */
function TimelineStop({
  stop,
  locale,
  last,
}: {
  stop: StoryFolderEntry;
  locale: Locale;
  /** The last stop shown: no line runs on past its dot. */
  last: boolean;
}) {
  const t = useTranslations("storyFolders");
  const when = stopDateLabel(stop, locale);
  const places = destinationNames(stop.regions, locale).join(", ");

  return (
    <li className="relative flex items-start gap-3 py-2">
      {/* The line to the next stop: from this dot's centre (py-2 + mt-1.5
          + half the 0.875rem dot = 1.3125rem down) to the same point in
          the next row, so it only ever joins two dots. */}
      {last ? null : (
        <span
          aria-hidden="true"
          className="absolute top-[1.3125rem] -bottom-[1.3125rem] left-[0.8125rem] w-0.5 rounded-full bg-accent/30"
        />
      )}
      <span
        aria-hidden="true"
        className="relative z-10 mt-1.5 ml-[0.4375rem] block h-3.5 w-3.5 shrink-0 rounded-full border-[3px] border-accent bg-surface"
      />
      <Link
        href={storyHref(stop)}
        className="press -mt-1 flex min-h-16 min-w-0 flex-1 items-start gap-3 rounded-2xl p-1.5 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold tracking-wide text-accent uppercase">
            {when ? (
              <>
                {when.dates}
                {when.days > 1 ? (
                  <span className="font-semibold text-muted-foreground normal-case">
                    {" · "}
                    {t("trip.days", { count: when.days })}
                  </span>
                ) : null}
              </>
            ) : (
              <span className="text-muted-foreground normal-case">
                {t("trip.noDates")}
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-[0.9375rem] leading-snug font-semibold break-words text-pretty">
            {stop.title}
          </span>
          {places ? (
            <span className="mt-0.5 block text-xs break-words text-muted-foreground">
              {places}
            </span>
          ) : null}
          {/* Filing requires published, so only an exception (a story
              unpublished after filing) is worth a note. */}
          {stop.lifecycleStatus !== "published" ? (
            <span className="mt-0.5 block text-xs font-medium text-destructive">
              {t("trip.unpublished")}
            </span>
          ) : null}
        </span>
        <span
          aria-hidden="true"
          className="relative block aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl bg-surface-muted"
        >
          <LazyMount>
            <StoryCoverThumbnail
              mediaId={stop.coverMediaId ?? null}
              altText={null}
              fallbackSizes="80px"
            />
          </LazyMount>
        </span>
      </Link>
    </li>
  );
}

/**
 * Where a story opens from here: its public page once published, otherwise
 * its editor (a draft has no public page to open).
 */
function storyHref(story: StoryFolderEntry): string {
  return story.lifecycleStatus === "published"
    ? `/stories/${story.slug}`
    : `/stories/${story.id}/edit`;
}

/**
 * Step one (mainId null): every published story not itself filed under
 * another is a possible main story. Step two edits that trip: its current
 * sub stories start ticked (untick to take one out), and any other published
 * story with no sub stories of its own (one level only, WHV14) can be ticked
 * in. A story already in ANOTHER trip is offered too, labelled, since
 * adding it here moves it. Drafts never appear: set_story_parent() refuses
 * them, so they are summed up on the page instead.
 */
function FolderPicker({
  stories,
  countryFilter,
  mainId,
  subCount,
  byId,
  onPickMain,
  onBack,
  onCancel,
  onSave,
  pending,
  inSheet,
}: {
  stories: TripStory[];
  /** The page's display filter; it narrows step one only. */
  countryFilter: CountrySlug | "all";
  mainId: string | null;
  subCount: (id: string) => number;
  byId: Map<string, TripStory>;
  onPickMain: (id: string) => void;
  onBack: () => void;
  onCancel: () => void;
  onSave: (mainId: string, addIds: string[], removeIds: string[]) => void;
  pending: boolean;
  inSheet: boolean;
}) {
  const t = useTranslations("storyFolders");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const main = mainId ? byId.get(mainId) : undefined;
  // The trip's sub stories as they are now -- the starting ticks, and
  // what Save diffs against. FolderPicker is keyed by mainId, so this is
  // read once per trip opened.
  const [current] = useState(
    () =>
      new Set(
        main
          ? stories.filter((s) => s.parentStoryId === main.id).map((s) => s.id)
          : [],
      ),
  );
  const [selected, setSelected] = useState<Set<string>>(() => new Set(current));

  const candidates = main
    ? [
        // Its own sub stories first, ticked; each group last updated
        // first, ties by title (the RPC returns them A-Z).
        ...sortByLastUpdated(
          stories.filter((s) => current.has(s.id)),
          locale,
        ),
        ...sortByLastUpdated(
          stories.filter(
            (s) =>
              s.linkable &&
              s.id !== main.id &&
              // Same country as the main story, whatever the page filter
              // says: set_story_parent() has no country rule of its own.
              countryOf(s) === countryOf(main) &&
              !current.has(s.id) &&
              subCount(s.id) === 0,
          ),
          locale,
        ),
      ]
    : sortByLastUpdated(
        stories.filter(
          (s) =>
            s.linkable &&
            !s.parentStoryId &&
            (countryFilter === "all" || countryOf(s) === countryFilter),
        ),
        locale,
      );
  const addIds = [...selected].filter((id) => !current.has(id));
  const removeIds = [...current].filter((id) => !selected.has(id));
  const changed = addIds.length + removeIds.length > 0;
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? candidates.filter((s) =>
        (s.title ?? s.slug).toLowerCase().includes(needle),
      )
    : candidates;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className={inSheet ? "" : "mt-1"}>
      <p className="text-xs font-bold tracking-wide text-accent uppercase">
        {t("picker.step", { step: main ? 2 : 1 })}
      </p>
      {main ? (
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {t("picker.subHint", { parent: main.title ?? "" })}
        </p>
      ) : (
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {t("picker.mainHint")}
        </p>
      )}

      {candidates.length > SEARCH_THRESHOLD ? (
        // Same shape as the stories filter bar's search: the border sits on
        // the input itself, so the app's one focus ring wraps it cleanly.
        // text-base (16px) stops iOS zooming the page on focus.
        <label className="relative mt-3 block">
          <span className="sr-only">{t("picker.search")}</span>
          <StorySearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-foreground/50" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("picker.search")}
            className="min-h-11 w-full rounded-full border border-border-subtle bg-surface py-2 pr-4 pl-10 text-base"
          />
        </label>
      ) : null}

      {candidates.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {main ? t("picker.noCandidates") : t("empty")}
        </p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("picker.noMatches")}
        </p>
      ) : main ? (
        <ul className="mt-3 flex flex-col gap-2">
          {shown.map((story) => {
            const currentParent =
              story.parentStoryId && story.parentStoryId !== main.id
                ? byId.get(story.parentStoryId)
                : undefined;
            const checked = selected.has(story.id);
            return (
              <li key={story.id}>
                <label
                  className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                    checked
                      ? "border-accent/60 bg-accent/8"
                      : "border-border-subtle hover:bg-surface-muted"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(story.id)}
                    className="sr-only"
                  />
                  <MiniThumb story={story} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-snug font-semibold break-words text-pretty">
                      {story.title}
                    </span>
                    {currentParent ? (
                      <span className="mt-0.5 block text-xs break-words text-muted-foreground">
                        {t("picker.inFolder", {
                          parent: currentParent.title ?? "",
                        })}
                      </span>
                    ) : null}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      checked
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border-subtle"
                    }`}
                  >
                    {checked ? (
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                      </svg>
                    ) : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {shown.map((story) => (
            <li key={story.id}>
              <button
                type="button"
                onClick={() => onPickMain(story.id)}
                className="press flex min-h-14 w-full items-center gap-3 rounded-xl border border-border-subtle p-2 text-left transition-colors hover:border-accent/60 hover:bg-surface-muted"
              >
                <MiniThumb story={story} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-snug font-semibold break-words text-pretty">
                    {story.title}
                  </span>
                  {subCount(story.id) > 0 ? (
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {t("picker.hasSubStories", {
                        count: subCount(story.id),
                      })}
                    </span>
                  ) : null}
                </span>
                <ChevronIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Stays in reach at the bottom of a long list in the sheet. */}
      <div
        className={`flex flex-wrap gap-3 ${
          inSheet
            ? "sticky bottom-0 -mx-1 mt-3 bg-gradient-to-t from-surface from-70% to-transparent px-1 pt-4 pb-1"
            : "mt-4"
        }`}
      >
        {main ? (
          <>
            <button
              type="button"
              disabled={!changed || pending}
              onClick={() => onSave(main.id, addIds, removeIds)}
              className="press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-accent-foreground disabled:opacity-50 sm:flex-none"
            >
              {t("picker.save", { count: selected.size })}
            </button>
            <button
              type="button"
              onClick={onBack}
              className="press inline-flex min-h-12 items-center justify-center rounded-full border border-border-subtle bg-surface px-5 text-sm font-bold"
            >
              {t("picker.back")}
            </button>
          </>
        ) : !inSheet ? (
          <button
            type="button"
            onClick={onCancel}
            className="press inline-flex min-h-11 items-center justify-center rounded-full border border-border-subtle px-5 text-sm font-bold"
          >
            {t("picker.cancel")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * A story's cover as a small square: the same owner-checked, signed-URL
 * thumbnail My Stories uses (cover photo, or the shared illustrated fallback
 * when a story has none). Decorative -- the title always sits beside it --
 * so it is hidden from screen readers and keeps names to the title alone.
 */
function MiniThumb({ story }: { story: StoryFolderEntry }) {
  return (
    <span
      aria-hidden="true"
      className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-muted"
    >
      <StoryCoverThumbnail
        mediaId={story.coverMediaId ?? null}
        altText={null}
        fallbackSizes="44px"
      />
    </span>
  );
}
