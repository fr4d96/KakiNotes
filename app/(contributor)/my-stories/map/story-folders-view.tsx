"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BackLink } from "@/components/back-link";
import { setStoryParentAction } from "./actions";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useIsPhone } from "@/components/ui/use-is-phone";
import { StoryCoverThumbnail } from "../story-cover-thumbnail";
import {
  ChevronIcon,
  CloseIcon,
  PlusIcon,
  RouteIcon,
  StorySearchIcon,
} from "@/components/icons";
import type { StoryFolderEntry } from "@/lib/story/story-folders";
import { sortByLastUpdated } from "@/lib/story/folder-sort";

/** Past this many candidates the picker grows a search box. */
const SEARCH_THRESHOLD = 6;
/** Past this many trips the page grows a "find a trip" box. */
const TRIP_SEARCH_THRESHOLD = 4;
/** How many sub story covers a collapsed trip card previews. */
const PREVIEW_THUMBS = 4;

/**
 * Trips (story folders, supabase/migrations/20261021085920_story_folders.sql).
 * One level only: a published main story groups published sub stories under
 * it. Called "Folders" until 2026-12-02; the data model, the route
 * (/my-stories/map) and the i18n namespace (storyFolders) keep the old name so
 * links and bookmarks keep working.
 *
 * Redesigned 2026-12-02 (long titles were cut to one line everywhere):
 * - Every title wraps in full -- nothing on this page truncates a title.
 * - Each trip is a card led by its main story's cover, with a strip of its
 *   sub stories' covers, and three actions: Journey, Add stories, and a
 *   Show/Hide toggle that opens the sub stories as a numbered route.
 * - Published stories in no trip are shown in their own strip, each one tap
 *   away from starting a trip with it as the main story (step two of the
 *   picker directly).
 * - Many trips grow a "find a trip" box that matches main and sub titles.
 *
 * The picker is unchanged in what it may offer: tap the main story, then
 * tick its sub stories. On a phone it is a BottomSheet; from md up it sits
 * inline under the button (components/ui/use-is-phone.ts).
 *
 * Every filing calls setStoryParentAction, one story at a time, which
 * re-derives ownership and eligibility server-side (Engineering Rule 2) --
 * the eligibility filters here only keep impossible choices out of the list.
 */
export function StoryFoldersView({
  stories: initialStories,
}: {
  stories: StoryFolderEntry[];
}) {
  const t = useTranslations("storyFolders");
  const router = useRouter();
  const { showToast } = useToast();
  const isPhone = useIsPhone();
  const locale = useLocale();
  const [stories, setStories] = useState(initialStories);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [tripQuery, setTripQuery] = useState("");
  const [removeTarget, setRemoveTarget] = useState<StoryFolderEntry | null>(
    null,
  );
  // null = picker closed; mainId null = step one (pick the main story).
  const [picker, setPicker] = useState<{ mainId: string | null } | null>(null);

  const byId = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);
  const childrenOf = useMemo(() => {
    const map = new Map<string, StoryFolderEntry[]>();
    for (const s of stories) {
      if (!s.parentStoryId) continue;
      const list = map.get(s.parentStoryId) ?? [];
      list.push(s);
      map.set(s.parentStoryId, list);
    }
    return map;
  }, [stories]);
  const subCount = (id: string) => childrenOf.get(id)?.length ?? 0;

  const trips = stories.filter((s) => subCount(s.id) > 0);
  const filedCount = stories.filter(
    (s) => s.parentStoryId && byId.has(s.parentStoryId),
  ).length;
  // Published, in no trip, heading none: one tap from starting a trip.
  const loose = sortByLastUpdated(
    stories.filter(
      (s) => s.linkable && !s.parentStoryId && subCount(s.id) === 0,
    ),
    locale,
  );
  const draftCount = stories.filter(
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

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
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
    setExpanded((prev) => new Set(prev).add(mainId));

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

  async function removeStory(story: StoryFolderEntry) {
    const previousParentId = story.parentStoryId;
    setPending(true);
    setStories((prev) =>
      prev.map((s) => (s.id === story.id ? { ...s, parentStoryId: null } : s)),
    );
    const result = await setStoryParentAction(story.id, null, previousParentId);
    setPending(false);
    if (!result.ok) {
      setStories((prev) =>
        prev.map((s) =>
          s.id === story.id ? { ...s, parentStoryId: previousParentId } : s,
        ),
      );
      showToast(result.error, "error");
      return;
    }
    showToast(t("toasts.removed", { child: story.title ?? "" }));
    router.refresh();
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
          once trips exist, the cards say it better. */}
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

      <section className="mt-6" aria-labelledby="your-trips-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="your-trips-heading" className="text-xl font-bold">
            {t("yourTrips")}
          </h2>
        </div>

        {trips.length > TRIP_SEARCH_THRESHOLD ? (
          <label className="relative mt-3 block">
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
          <ul className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
            {shownTrips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                subStories={childrenOf.get(trip.id) ?? []}
                expanded={expanded.has(trip.id) || needle !== ""}
                onToggle={() => toggleExpanded(trip.id)}
                onAdd={() => setPicker({ mainId: trip.id })}
                pending={pending}
                onRequestRemove={setRemoveTarget}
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
                    <StoryCoverThumbnail
                      mediaId={story.coverMediaId ?? null}
                      altText={null}
                      fallbackSizes="160px"
                    />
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

      <ConfirmDialog
        open={removeTarget !== null}
        title={t("trip.removeDialog.title")}
        description={
          removeTarget
            ? t("trip.removeDialog.description", {
                child: removeTarget.title ?? "",
                parent: byId.get(removeTarget.parentStoryId ?? "")?.title ?? "",
              })
            : undefined
        }
        confirmLabel={t("trip.removeDialog.confirm")}
        pending={pending}
        onConfirm={() => {
          if (removeTarget) removeStory(removeTarget);
          setRemoveTarget(null);
        }}
        onCancel={() => setRemoveTarget(null)}
      />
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

/** A little dotted route between three pins: the page's empty state. */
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
 * One trip: the main story's cover and full title (a link to the story),
 * a strip of its sub stories' covers, the three actions, and -- when open --
 * the sub stories as a numbered route, each with its full title and a
 * remove button.
 */
function TripCard({
  trip,
  subStories,
  expanded,
  onToggle,
  onAdd,
  pending,
  onRequestRemove,
}: {
  trip: StoryFolderEntry;
  subStories: StoryFolderEntry[];
  expanded: boolean;
  onToggle: () => void;
  onAdd: () => void;
  pending: boolean;
  onRequestRemove: (story: StoryFolderEntry) => void;
}) {
  const t = useTranslations("storyFolders");
  const listId = useId();
  const title = trip.title ?? "";
  const extra = subStories.length - PREVIEW_THUMBS;

  return (
    <li className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-sm">
      <Link
        href={storyHref(trip)}
        aria-label={t("trip.openMainStory", { title })}
        className="group block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <span
          aria-hidden="true"
          className="relative block aspect-[16/9] w-full overflow-hidden bg-surface-muted"
        >
          <span className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none">
            <StoryCoverThumbnail
              mediaId={trip.coverMediaId ?? null}
              altText={null}
              fallbackSizes="(min-width: 768px) 360px, 100vw"
            />
          </span>
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
          <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold tracking-wide text-white uppercase backdrop-blur-sm">
            {t("trip.mainStory")}
          </span>
          {/* Sub story covers, overlapping like a deck of photos. */}
          <span className="absolute right-3 bottom-3 flex items-center">
            {subStories.slice(0, PREVIEW_THUMBS).map((child, i) => (
              <span
                key={child.id}
                className="relative -ml-2.5 block h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-surface-muted shadow first:ml-0"
                style={{ zIndex: PREVIEW_THUMBS - i }}
              >
                <StoryCoverThumbnail
                  mediaId={child.coverMediaId ?? null}
                  altText={null}
                  fallbackSizes="36px"
                />
              </span>
            ))}
            {extra > 0 ? (
              <span className="relative -ml-2.5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-black/70 text-xs font-bold text-white">
                +{extra}
              </span>
            ) : null}
          </span>
        </span>
        <span className="block px-4 pt-3">
          <span className="block text-lg leading-snug font-bold break-words text-balance">
            {title}
          </span>
          <span className="mt-1 block text-xs font-medium text-muted-foreground">
            {t("trip.subStoryCount", { count: subStories.length })}
            {trip.lifecycleStatus !== "published"
              ? ` · ${t("trip.unpublished")}`
              : ""}
          </span>
        </span>
      </Link>

      <div className="flex flex-wrap items-center gap-2 px-3 pt-3 pb-3">
        {/* The trip's journey: this trip's main story and its sub stories
            on a map (/my-stories/journey/<main story id>). Only a published
            main story has one -- that page lists published stories only. */}
        {trip.lifecycleStatus === "published" ? (
          <Link
            href={`/my-stories/journey/${trip.id}`}
            aria-label={t("trip.openJourney", { title })}
            className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent/12 px-4 text-sm font-bold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <RouteIcon className="h-4 w-4" />
            {t("trip.journey")}
          </Link>
        ) : null}
        {trip.linkable ? (
          <button
            type="button"
            onClick={onAdd}
            disabled={pending}
            aria-label={t("trip.addStoriesTo", { title })}
            className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border-subtle px-4 text-sm font-semibold disabled:opacity-50"
          >
            <PlusIcon className="h-4 w-4" />
            {t("trip.addStories")}
          </button>
        ) : null}
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={onToggle}
          className="press ml-auto inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-foreground/80 hover:bg-surface-muted"
        >
          {expanded
            ? t("trip.hideStories")
            : t("trip.showStories", { count: subStories.length })}
          <ChevronIcon
            className={`h-4 w-4 transition-transform duration-200 ${expanded ? "-rotate-90" : "rotate-90"}`}
          />
        </button>
      </div>

      {expanded ? (
        // A numbered route: the dotted line ties the stops together, like
        // the journey map the trip opens.
        <ol
          id={listId}
          aria-label={t("trip.storiesOf", { title })}
          className="relative border-t border-border-subtle px-3 py-3 motion-safe:animate-[vt-in-rise_220ms_ease-out]"
        >
          <span
            aria-hidden="true"
            className="absolute top-8 bottom-8 left-[1.6rem] border-l-2 border-dotted border-accent/40"
          />
          {subStories.map((child, i) => (
            <li
              key={child.id}
              className="relative flex items-start gap-3 py-1.5"
            >
              <span
                aria-hidden="true"
                className="relative z-10 mt-3.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-black text-accent-foreground ring-4 ring-surface"
              >
                {i + 1}
              </span>
              <Link
                href={storyHref(child)}
                className="press flex min-h-14 min-w-0 flex-1 items-start gap-3 rounded-xl p-1.5 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span
                  aria-hidden="true"
                  className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-muted"
                >
                  <StoryCoverThumbnail
                    mediaId={child.coverMediaId ?? null}
                    altText={null}
                    fallbackSizes="48px"
                  />
                </span>
                <span className="min-w-0 flex-1 self-center">
                  <span className="block text-sm leading-snug font-semibold break-words text-pretty">
                    {child.title}
                  </span>
                  {/* Filing requires published, so only an exception (a
                      story unpublished after filing) is worth a note. */}
                  {child.lifecycleStatus !== "published" ? (
                    <span className="mt-0.5 block text-xs font-medium text-destructive">
                      {t("trip.unpublished")}
                    </span>
                  ) : null}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => onRequestRemove(child)}
                disabled={pending}
                aria-label={t("trip.remove", { title: child.title ?? "" })}
                title={t("trip.remove", { title: child.title ?? "" })}
                className="press mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground/50 hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ol>
      ) : null}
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
  stories: StoryFolderEntry[];
  mainId: string | null;
  subCount: (id: string) => number;
  byId: Map<string, StoryFolderEntry>;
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
              !current.has(s.id) &&
              subCount(s.id) === 0,
          ),
          locale,
        ),
      ]
    : sortByLastUpdated(
        stories.filter((s) => s.linkable && !s.parentStoryId),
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
