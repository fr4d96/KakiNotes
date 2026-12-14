"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  revisionInputSchema,
  imageBlockMediaIds,
  markdownToStoryContent,
  storyContentText,
  type StoryContentBlock,
} from "@/lib/validation/story";
import { removeMediaEmbeds } from "@/lib/story/markdown-media";
import { getStoryStarters, outlineMarkdown } from "@/lib/story/story-starters";
import { StoryStartersCard } from "@/components/story/story-starters-card";
import {
  CloseIcon,
  LightBulbIcon,
  MapPinIcon,
  PlusIcon,
} from "@/components/icons";
import type { Locale } from "@/i18n/locales";
import { expensePerMonth, formatMonths } from "@/lib/story/expense-per-month";
import { currencyLabel, formatMoneyCents } from "@/lib/i18n/format";
import { DEFAULT_CURRENCY } from "@/lib/story/currency";
import {
  StoryContentEditor,
  type StoryContentEditorHandle,
} from "@/components/story/story-content-editor";
import { ImageUploadManager } from "@/components/story/image-upload-manager";
import { ContentImportPanel } from "@/components/story/content-import-panel";
import {
  LocationSearch,
  type LocationMatch,
} from "@/components/story/location-search";
import { MutationQueue } from "@/lib/story/mutation-queue";
import { firstIssueMessage } from "@/lib/validation/issue-messages";
import { getErrorMessage } from "@/lib/errors";
import type {
  RevisionMediaItem,
  RevisionTagSelection,
  RevisionExpenseSelection,
} from "@/lib/story/contributor-queries";
import type {
  ActiveRegion,
  ActiveDestination,
  ActiveTag,
  ActiveExpenseCategory,
  ActiveCountry,
} from "@/lib/story/active-lookups";
import {
  countryMessageSegment,
  isCountrySlug,
  DEFAULT_COUNTRY_SLUG,
} from "@/lib/story/countries";
import {
  saveRevisionFieldsAction,
  setLocationsAction,
  setTagsAction,
  setExpensesAction,
} from "@/app/(contributor)/stories/[id]/edit/actions";
import { TagEditor } from "@/components/story/tag-editor";
import {
  ExpenseBreakdown,
  expenseRowsToPayload,
  breakdownTotalDollars,
  type ExpenseDraftRow,
} from "@/components/story/expense-breakdown";
import { ExpenseDonut } from "@/components/story/expense-donut";
import { TripDateField } from "@/components/story/trip-date-field";
import { StoryStepProgress } from "@/components/story/story-steps";
import {
  STORY_STEPS,
  missingStoryRequirements,
  type StoryStepId,
} from "@/lib/story/steps";

export type StoryEditFormProps = {
  storyId: string;
  revisionId: string;
  initialVersion: number;
  initialTitle: string;
  initialExcerpt: string;
  initialContentJson: StoryContentBlock[];
  initialTripStartDate: string | null;
  initialTripEndDate: string | null;
  initialTripYear: number | null;
  initialTotalExpenseNzdCents: number | null;
  initialContributorNote: string;
  initialLocations: Array<{
    regionId: string | null;
    /**
     * A typed region/area, for one not in the curated `regions` table
     * (20261015_custom_region_labels.sql). Mutually exclusive with
     * regionId.
     */
    customRegionLabel: string | null;
    destinationId: string | null;
    /** A typed place, for somewhere not in `destinations` (20260903140000). */
    customDestinationLabel: string | null;
    sortOrder: number;
  }>;
  initialTags: RevisionTagSelection[];
  /** The revision's saved per-category expense breakdown, if any. */
  initialExpenses: RevisionExpenseSelection[];
  initialMedia: RevisionMediaItem[];
  /**
   * The viewer's plan image limit for this story (null = unlimited);
   * omitted = the free cap. Passed to the upload panel for messaging only.
   */
  imageLimit?: number | null;
  /** Every active region, across every country -- filtered to the selected country client-side (see `countries` below). */
  regions: ActiveRegion[];
  /** Every active destination, across every country -- filtered alongside `regions`. */
  destinations: ActiveDestination[];
  /**
   * Display name of the story's own country, for the location-match-failure
   * copy (editor.fields.unmatchedPlace(Named), now `{country}`-parameterized
   * rather than hard-coding "New Zealand"). Defaults to New Zealand's name
   * so every call site that predates China (editorial import, moderation
   * preview) keeps its exact previous copy without passing anything new.
   */
  countryName?: string;
  /**
   * Active countries for the Country select above the location rows
   * (product decision: country picked above region). Optional, defaulting
   * to empty, so a call site that has not been updated yet (there should
   * be none left after this change, but this keeps the component from
   * crashing if one is) just renders no country options rather than
   * throwing.
   */
  countries?: ActiveCountry[];
  /**
   * The story's country slug right now (get_story_country()). Drives the
   * Country select's value/default and which regions/destinations are
   * offered. Falls back to DEFAULT_COUNTRY_SLUG (new-zealand) when absent
   * -- same "unchanged historical behaviour" default every other
   * country-aware call site in this codebase uses.
   */
  initialCountrySlug?: string;
  /** Suggestions only -- a contributor may add any label they like. */
  tags: ActiveTag[];
  /**
   * The whole vocabulary for the expense breakdown -- CURATED, unlike
   * tags: this list is a ceiling, and nothing in the UI or the RPC lets a
   * contributor invent a category (see
   * components/story/expense-breakdown.tsx for why).
   */
  expenseCategories: ActiveExpenseCategory[];
  /**
   * ISO 4217 code of this revision's amounts (story_revisions.currency, set
   * by the database from the story's country -- never chosen here). NZD
   * when absent, which is what every amount was before 20261121.
   */
  currency?: string;
  /**
   * Editorial-only addition (Prompt 4 Sub-phase 4): shows the paste/convert
   * content-import panel above the rich text editor. Omitted (falsy) by
   * every self-service call site, which is what keeps this component's
   * existing self-service behavior completely unchanged -- the import
   * panel and its mutation-queue integration only exist when a caller
   * explicitly opts in.
   */
  showContentImport?: boolean;
  /**
   * True only for a story's very first revision (revision_number === 1,
   * the self-service edit page's own signal) -- heads the page "New Story"
   * instead of "Edit Story" for the moment right after /stories/new
   * redirects here, since seeing "Edit Story" on a draft you just clicked
   * "Start writing" on read as a mismatch. Once the story has gone through
   * a submit/changes-requested/resubmit cycle (revision_number > 1), or
   * for the editorial import page (which never passes this at all -- an
   * editor preparing someone else's story is always "editing", never
   * "creating their own new story"), it's "Edit Story" as before.
   */
  isNewStory?: boolean;
  /**
   * Which step of the timeline to open on -- the edit page reads it from
   * `?step=`, which is how the preview page (step 6) sends a contributor
   * back to the exact step they need to fix. Anything unrecognised falls
   * back to the first step, so a hand-typed URL can never land on nothing.
   */
  initialStep?: StoryStepId;
};

const FIELDS_SAVE_DEBOUNCE_MS = 600;

/** See the StoryStepProgress call below. Module-level so it is one stable array. */
const REVIEW_STEP_LOCK: StoryStepId[] = ["review"];

/** The writing-prompts card, which the light bulb button opens and closes. */
const STARTERS_CARD_ID = "story-starters";

/** One place added on the Places step: a card with a pin, its two fields
 * (side by side from `sm`), and a remove button. */
const LOCATION_CARD =
  "nf-reveal flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-surface-muted/40 p-2.5 pl-3";
const LOCATION_INPUT =
  "h-10 w-full min-w-0 rounded-xl border border-border-subtle bg-background px-3 text-sm dark:bg-transparent";

function RemoveLocationButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-muted hover:text-destructive"
    >
      <CloseIcon aria-hidden className="h-4 w-4" />
    </button>
  );
}

/** The pinned Back / Next bar's two button looks: pill-shaped, 44px tall. */
const NAV_SECONDARY =
  "press inline-flex min-h-11 min-w-0 items-center rounded-full border border-border-subtle px-4 text-sm font-medium hover:bg-surface-muted";
const NAV_PRIMARY =
  "press inline-flex min-h-11 min-w-0 items-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-sm transition-opacity hover:opacity-90";

/** Ties the disabled "Review & submit" button to the reason it is disabled. */
const MISSING_REQUIREMENTS_ID = "story-missing-requirements";

/**
 * One step of the timeline. Always mounted; hidden with a class when it is
 * not the current step. Defined at module scope, NOT inside the form's
 * render -- a component created during render is a new component type on
 * every render, so React would unmount and remount its whole subtree on
 * each keystroke, tearing down the uncontrolled rich text editor and any
 * in-flight image upload with it. (The React Compiler's
 * "Cannot create components during render" rule caught exactly this.)
 */
function StepSection({
  id,
  activeStep,
  children,
}: {
  id: StoryStepId;
  activeStep: StoryStepId;
  children: React.ReactNode;
}) {
  const t = useTranslations("editor");
  const label = t(`stepLabels.${id}` as never);
  return (
    <section
      id={`story-step-${id}`}
      aria-label={label}
      className={`space-y-6 ${activeStep === id ? "" : "hidden"}`}
    >
      {children}
    </section>
  );
}

/**
 * Visual + a11y marker for a required field label -- title, story content,
 * locations, and tags (see the preview page's `missingRequirements` gate,
 * which is where these are actually enforced; this form never blocks
 * autosave itself on them, since a contributor fills them in incrementally).
 * `aria-hidden` on the glyph plus a visually-hidden "required" is the usual
 * pattern -- a screen reader shouldn't read a bare "asterisk".
 */
/** Sentinel for "the save failed and the error said nothing useful". */
const SAVE_FAILED = "__save_failed__";

function RequiredMark() {
  const t = useTranslations("common");
  return (
    <span className="text-destructive">
      <span aria-hidden="true"> *</span>
      <span className="sr-only">{t("requiredSuffix")}</span>
    </span>
  );
}

/**
 * Ambient autosave status, replacing the "Draft saved." toast that used to
 * fire on every debounced field save.
 *
 * Three things this fixes. It no longer claims "Saved" on a draft that has
 * not been saved this session (the old line was a bare ternary, so an
 * untouched form read as freshly saved). It says WHEN, because "Saved" with
 * no time is exactly as reassuring as nothing at all once you have been
 * typing for a while. And its aria-live region is `off` while idle and only
 * announces on the transition into a settled state, so a screen reader is
 * told "Saved" once after you stop typing, rather than on every pause.
 *
 * The relative time re-renders on a 30s interval, but ONLY while a save has
 * actually happened -- no timer runs on a form nobody has edited.
 */
type SaveTimeTranslator = (
  key: "justNow" | "minutesAgo" | "hoursAgo",
  values?: { count: number },
) => string;

function relativeSaveTime(
  from: number,
  now: number,
  t: SaveTimeTranslator,
): string {
  const seconds = Math.max(0, Math.round((now - from) / 1000));
  if (seconds < 45) return t("justNow");
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t("minutesAgo", { count: minutes });
  const hours = Math.round(minutes / 60);
  return t("hoursAgo", { count: hours });
}

function SaveStatus({
  saving,
  lastSavedAt,
}: {
  saving: boolean;
  lastSavedAt: number | null;
}) {
  const t = useTranslations("editor.save");
  const [now, setNow] = useState(() => Date.now());

  // No synchronous setState here: a fresh stamp makes `now` at most one
  // tick stale, and relativeSaveTime() floors at 0, so the label reads
  // "just now" either way. The interval is the only writer.
  useEffect(() => {
    if (lastSavedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [lastSavedAt]);

  const label = saving
    ? t("saving")
    : lastSavedAt !== null
      ? t("savedAt", {
          when: relativeSaveTime(lastSavedAt, now, t as SaveTimeTranslator),
        })
      : t("notSavedYet");

  return (
    <span
      className="flex items-center gap-2 text-muted-foreground tabular-nums"
      // Announce the settled result, not every keystroke's "Saving…".
      aria-live={saving ? "off" : "polite"}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${
          saving
            ? "animate-pulse bg-accent"
            : lastSavedAt !== null
              ? "bg-accent/45"
              : "bg-border-subtle"
        }`}
      />
      {label}
    </span>
  );
}

export function StoryEditForm({
  storyId,
  revisionId,
  initialVersion,
  initialTitle,
  initialExcerpt,
  initialContentJson,
  initialTripStartDate,
  initialTripEndDate,
  initialTripYear,
  initialTotalExpenseNzdCents,
  initialContributorNote,
  initialLocations,
  initialTags,
  initialExpenses,
  initialMedia,
  imageLimit,
  regions,
  destinations,
  countryName,
  countries = [],
  initialCountrySlug,
  tags,
  expenseCategories,
  currency = DEFAULT_CURRENCY,
  showContentImport,
  isNewStory = false,
  initialStep = "title",
}: StoryEditFormProps) {
  const t = useTranslations("editor");
  const tCountry = useTranslations("countryContent");
  const locale = useLocale() as Locale;
  const tValidation = useTranslations("validation");
  const versionRef = useRef(initialVersion);
  const [conflict, setConflict] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [, forceRerender] = useState(0);

  // When a mutation last actually landed. Drives the status line below.
  // Null until the first successful save of this session, so a freshly
  // opened draft does not claim to have just saved something. Stamped from
  // each mutation's own success branch rather than from the queue's
  // onSettled: onSettled runs inside the useMemo factory that builds the
  // queue, which React treats as render phase, and both reading a ref and
  // calling Date.now() there are render-phase violations the compiler
  // rejects outright. The success branches are ordinary async callbacks.
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const queue = useMemo(() => {
    const q = new MutationQueue({
      onVersionConflict: () => setConflict(true),
      // Stores the raw message, or SAVE_FAILED when the error carries none
      // -- translated at render below. Deliberately NOT translated here:
      // this callback is built inside the useMemo factory, which React
      // treats as render phase, and reading a translator (or a ref holding
      // one) there is exactly the violation the comment above describes.
      // A sentinel rather than "" because the banner is rendered behind a
      // truthiness check, and an empty string would silently show nothing.
      onError: (_slot, error) =>
        setSaveError(getErrorMessage(error, "") || SAVE_FAILED),
      // `saving` must stay true whenever ANY mutation is queued or running
      // across ANY slot -- not merely "the mutation that just settled did."
      // Reading queue.hasPending() at the moment of settling (rather than
      // hardcoding false) is what keeps the indicator correct across the
      // gap between one slot's mutation finishing and a still-pending
      // different slot's mutation starting. See
      // lib/story/mutation-queue.test.ts's "R6-7" describe block for the
      // regression test on the underlying primitive.
      onSettled: () => setSaving(q.hasPending()),
    });
    return q;
  }, []);

  function bumpVersion() {
    forceRerender((n) => n + 1);
  }

  const [title, setTitle] = useState(initialTitle);
  const [excerpt, setExcerpt] = useState(initialExcerpt);
  const [content, setContent] =
    useState<StoryContentBlock[]>(initialContentJson);
  const inlineMediaIds = useMemo(
    () => new Set(imageBlockMediaIds(content)),
    [content],
  );
  const [dateMode, setDateMode] = useState<"range" | "year">(
    initialTripYear ? "year" : "range",
  );
  const [tripStartDate, setTripStartDate] = useState(
    initialTripStartDate ?? "",
  );
  const [tripEndDate, setTripEndDate] = useState(initialTripEndDate ?? "");
  const [tripYear, setTripYear] = useState(
    initialTripYear ? String(initialTripYear) : "",
  );
  /** The story's stored total, "" when it has none. */
  const storedTotalDollars =
    initialTotalExpenseNzdCents != null
      ? String(initialTotalExpenseNzdCents / 100)
      : "";
  const [expenseDollars, setExpenseDollars] = useState(() => {
    if (storedTotalDollars !== "") return storedTotalDollars;
    // No stored total, but a saved breakdown: show its sum from the very
    // first render rather than an empty box that only fills in once a row
    // is touched. The effect below makes the STORED value catch up.
    return breakdownTotalDollars(
      initialExpenses.map((e) => ({
        categoryId: e.categoryId,
        name: e.name,
        slug: e.slug,
        amountDollars: String(e.amountNzdCents / 100),
        note: e.note ?? "",
      })),
    );
  });
  /**
   * Whether the headline total is still following the breakdown ("auto") or
   * has been typed by hand ("manual"). Starts as manual only for a story
   * that ALREADY has a total which the breakdown does not account for --
   * re-opening such a draft must not silently rewrite a figure its author
   * chose. A new story, or one whose total already equals its breakdown,
   * starts on auto.
   */
  const [expenseTotalMode, setExpenseTotalMode] = useState<"auto" | "manual">(
    () => {
      const breakdownCents = initialExpenses.reduce(
        (sum, e) => sum + e.amountNzdCents,
        0,
      );
      if (initialTotalExpenseNzdCents == null) return "auto";
      return initialTotalExpenseNzdCents === breakdownCents ? "auto" : "manual";
    },
  );
  // Edited on the Review page now (2026-12-01); held here only so every
  // fields autosave sends it back unchanged rather than blanking it.
  const [contributorNote] = useState(initialContributorNote);
  // The story's country (picked in the header when the story was started).
  // Falls back to DEFAULT_COUNTRY_SLUG when the server could
  // not resolve one (a signed-out render, or a call site that predates
  // this prop) -- same "new-zealand unless told otherwise" default
  // create_self_service_draft() itself applies.
  const [countrySlug] = useState<string>(
    initialCountrySlug && isCountrySlug(initialCountrySlug)
      ? initialCountrySlug
      : DEFAULT_COUNTRY_SLUG,
  );
  const selectedCountry = countries.find((c) => c.slug === countrySlug);
  // Nominatim's countrycodes / the Chinese-region-matching fallback both
  // need a real value even before `countries` has loaded (SSR passes it
  // down synchronously today, but this keeps the search from crashing on
  // an empty list) -- "nz" mirrors the exact previous hard-coded behaviour.
  const countryCode = selectedCountry?.code ?? "nz";
  const countryRegions = useMemo(
    () => regions.filter((r) => r.countrySlug === countrySlug),
    [regions, countrySlug],
  );
  const countryRegionIds = useMemo(
    () => new Set(countryRegions.map((r) => r.id)),
    [countryRegions],
  );
  const countryDestinations = useMemo(
    () => destinations.filter((d) => countryRegionIds.has(d.regionId)),
    [destinations, countryRegionIds],
  );

  /**
   * Localized display name for a country slug -- name_zh_cn when reading
   * in Chinese and the row has one, `name` otherwise (same null-means-
   * "show name" contract as every other vocab field in this schema). Falls
   * back to the `countryName` prop (then New Zealand's own copy) when
   * `countries` hasn't been passed at all, so a call site that predates
   * this change keeps its exact previous unmatched-place copy.
   */
  function countryDisplayName(slug: string): string {
    const match = countries.find((c) => c.slug === slug);
    if (match) {
      return locale === "zh-CN" && match.name_zh_cn
        ? match.name_zh_cn
        : match.name;
    }
    return countryName ?? tCountry("newZealand.name");
  }
  const resolvedCountryName = countryDisplayName(countrySlug);

  const [locations, setLocations] = useState(initialLocations);
  const [locationSearchNotice, setLocationSearchNotice] = useState<
    string | null
  >(null);
  const [selectedTags, setSelectedTags] =
    useState<RevisionTagSelection[]>(initialTags);
  // Amounts live here as the raw strings being typed, exactly like
  // expenseDollars above. Cents are derived once, at save time, by the one
  // shared expenseRowsToPayload().
  const [expenseRows, setExpenseRows] = useState<ExpenseDraftRow[]>(() =>
    initialExpenses.map((e) => ({
      categoryId: e.categoryId,
      name: e.name,
      slug: e.slug,
      amountDollars: String(e.amountNzdCents / 100),
      note: e.note ?? "",
    })),
  );

  // Which step of the timeline is on screen. Every step's section is
  // rendered and stays MOUNTED -- inactive ones are hidden with a class,
  // never conditionally rendered. That is load-bearing, not a style
  // preference: the rich text editor is uncontrolled (see
  // story-content-editor.tsx), so unmounting its step would throw away the
  // visible document and all of its undo history, and the image panel
  // would drop any upload still in flight.
  const [step, setStep] = useState<StoryStepId>(initialStep);
  // Writing prompts start closed; the light bulb by "Your story" opens them.
  const [startersOpen, setStartersOpen] = useState(false);
  const stepIndex = STORY_STEPS.findIndex((s) => s.id === step);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  // Set only by goToStep(), so the focus effect below fires on a real step
  // change and never on the initial render (which would rip focus off the
  // page the moment the editor loads).
  const stepChangedRef = useRef(false);

  function goToStep(next: StoryStepId) {
    if (next === step) return;
    stepChangedRef.current = true;
    setStep(next);
  }

  // A step change is a navigation: the new step's heading takes focus so a
  // screen reader announces where it landed and a keyboard user's next Tab
  // starts inside the new step, not wherever the old one left off.
  // `scrollTo` rather than scrollIntoView -- the sticky action bar would
  // otherwise sit over the heading it just focused.
  //
  // `behavior: "instant"`, NOT "smooth", and the distinction is load-bearing
  // rather than taste. app/globals.css sets `scroll-behavior: smooth` on
  // <html>, so a plain scrollTo animates too; any animated scroll is
  // cancellable, and the browser cancels it the moment something else moves
  // focus or the layout. That is exactly what "Add to story" does one frame
  // later -- it switches to this step and then inserts into the editor --
  // so the scroll to the top was being abandoned partway and the page came
  // to rest with the editor mostly above the viewport. "instant" also
  // overrides the CSS rule, which "auto" would not.
  useEffect(() => {
    if (!stepChangedRef.current) return;
    stepChangedRef.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    stepHeadingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const debounceHandle = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Synchronous ref, not just React state -- checked from inside the
  // debounce timer's callback (a plain closure, not a re-render), so a
  // keystroke-triggered autosave scheduled just before an import-apply
  // starts can never fire during it and race the destructive replace.
  // React state (applyingImport, below) exists only to drive UI disabling.
  const applyingImportRef = useRef(false);
  const [applyingImport, setApplyingImport] = useState(false);
  const richTextEditorRef = useRef<StoryContentEditorHandle>(null);

  const queueFieldsSave = useCallback(
    (next: {
      title: string;
      excerpt: string;
      content: StoryContentBlock[];
      dateMode: "range" | "year";
      tripStartDate: string;
      tripEndDate: string;
      tripYear: string;
      expenseDollars: string;
      contributorNote: string;
    }) => {
      if (debounceHandle.current) clearTimeout(debounceHandle.current);
      setSaving(true);
      debounceHandle.current = setTimeout(() => {
        // An import-apply is in progress -- it owns the "fields" slot for
        // its own destructive replace; a stale keystroke-triggered autosave
        // from just before the import started must become a no-op rather
        // than racing it.
        if (applyingImportRef.current) {
          setSaving(false);
          return;
        }
        const parsed = revisionInputSchema.safeParse({
          title: next.title,
          excerpt: next.excerpt,
          contentJson: next.content,
          tripStartDate: next.dateMode === "range" ? next.tripStartDate : "",
          tripEndDate: next.dateMode === "range" ? next.tripEndDate : "",
          tripYear:
            next.dateMode === "year" && next.tripYear
              ? Number(next.tripYear)
              : undefined,
          totalExpenseNzdCents: next.expenseDollars
            ? Math.round(Number(next.expenseDollars) * 100)
            : undefined,
          contributorNote: next.contributorNote,
        });
        if (!parsed.success) {
          setSaveError(
            firstIssueMessage(parsed.error, tValidation, "common.invalidInput"),
          );
          setSaving(false);
          return;
        }
        setSaveError(null);
        queue.enqueue("fields", async () => {
          const result = await saveRevisionFieldsAction(
            revisionId,
            versionRef.current,
            parsed.data,
            storyId,
          );
          if (result.ok) {
            // Authoritative: the server's own new version, not an assumed
            // "+1" (Prompt 4 Sub-phase 4: save_revision_draft() now returns
            // it). Every OTHER mutation on this form still does `+= 1`
            // deliberately -- their RPCs have nothing else useful to return
            // and always bump by exactly 1 unconditionally on success, so
            // that remains correct, not a bug.
            versionRef.current = result.version;
            bumpVersion();
            setLastSavedAt(Date.now());
            // No toast here on purpose. Autosave fires on a debounce as the
            // contributor types, so a per-save toast meant a notification
            // every few seconds during ordinary writing -- it covered part
            // of the form, and (being in an aria-live region) it interrupted
            // a screen reader mid-sentence on every pause. Save state is
            // ambient information, not an event worth announcing: it belongs
            // in the persistent status line in the header, which is where it
            // now lives. Toasts stay for things that actually happen ONCE
            // and need acknowledging (submission, deletion, an error).
          } else {
            throw new Error(result.error);
          }
        });
      }, FIELDS_SAVE_DEBOUNCE_MS);
    },
    [queue, revisionId, tValidation],
  );

  // Every field-backed value schedules its own save directly from the event
  // handler that changed it, rather than a single effect watching every
  // field — an effect that calls setState (queueing the debounced save
  // flips `saving`) on every keystroke is exactly the cascading-render
  // pattern React's own rules warn against; a save is a response to a
  // specific user action, not a resync with an external system.
  //
  // scheduleSave is a plain function recreated each render, so `title`,
  // `excerpt`, etc. below are always this render's (i.e. the last
  // committed) values — no ref needed. `overrides` supplies the one field
  // whose just-set value hasn't been committed to state yet at the moment
  // its own onChange handler calls this (state updates are async).
  type FieldsSnapshot = {
    title: string;
    excerpt: string;
    content: StoryContentBlock[];
    dateMode: "range" | "year";
    tripStartDate: string;
    tripEndDate: string;
    tripYear: string;
    expenseDollars: string;
    contributorNote: string;
  };

  function scheduleSave(overrides: Partial<FieldsSnapshot>) {
    queueFieldsSave({
      title,
      excerpt,
      content,
      dateMode,
      tripStartDate,
      tripEndDate,
      tripYear,
      expenseDollars,
      contributorNote,
      ...overrides,
    });
  }

  /**
   * Editorial content-import "Use this content": a destructive replacement
   * of the story body, on the SAME "fields" mutation-queue slot the normal
   * debounced autosave uses (so it coalesces with, rather than races,
   * anything already queued there). Unlike ordinary typing, visible editor
   * state (setContent) is only updated AFTER a successful save -- an
   * import that fails to save leaves the on-screen content exactly as it
   * was, and the caller (ContentImportPanel) keeps the converted blocks in
   * its own local state so the editor can retry without re-pasting.
   */
  async function applyImportedContent(
    blocks: StoryContentBlock[],
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    applyingImportRef.current = true;
    setApplyingImport(true);
    if (debounceHandle.current) {
      clearTimeout(debounceHandle.current);
      debounceHandle.current = null;
    }
    try {
      const parsed = revisionInputSchema.safeParse({
        title,
        excerpt,
        contentJson: blocks,
        tripStartDate: dateMode === "range" ? tripStartDate : "",
        tripEndDate: dateMode === "range" ? tripEndDate : "",
        tripYear:
          dateMode === "year" && tripYear ? Number(tripYear) : undefined,
        totalExpenseNzdCents: expenseDollars
          ? Math.round(Number(expenseDollars) * 100)
          : undefined,
        contributorNote,
      });
      if (!parsed.success) {
        return {
          ok: false,
          error: firstIssueMessage(
            parsed.error,
            tValidation,
            "common.invalidInput",
          ),
        };
      }

      setSaving(true);
      return await new Promise<{ ok: true } | { ok: false; error: string }>(
        (resolve) => {
          queue.enqueue("fields", async () => {
            const result = await saveRevisionFieldsAction(
              revisionId,
              versionRef.current,
              parsed.data,
              storyId,
            );
            if (result.ok) {
              versionRef.current = result.version;
              setContent(blocks);
              // The rich text editor is deliberately uncontrolled (see
              // story-content-editor.tsx) -- setContent() alone updates the
              // React state used to build the NEXT snapshot, but the
              // visible Plate document needs its own imperative resync, or
              // a subsequent keystroke's onChange would derive its
              // snapshot from the stale pre-import document and silently
              // undo the import on the next autosave.
              richTextEditorRef.current?.replaceContent(blocks);
              setSaveError(null);
              bumpVersion();
              setLastSavedAt(Date.now());
              resolve({ ok: true });
            } else {
              resolve({ ok: false, error: result.error });
              throw new Error(result.error);
            }
          });
        },
      );
    } finally {
      applyingImportRef.current = false;
      setApplyingImport(false);
    }
  }

  /**
   * An image was removed in the image panel: strip its embed tokens from the
   * story text too, so the editor stops showing an image the revision no
   * longer carries (the editor resolves embeds by mediaId through a private
   * preview URL, so an orphaned token keeps rendering there long after the
   * published page would show nothing at all). The database performs the
   * same strip authoritatively inside detach_story_media(); this is what
   * keeps THIS tab's in-memory content from re-saving the stale reference on
   * the next autosave -- which save_revision_draft would now reject.
   *
   * No save is scheduled: the detach mutation itself is what persists the
   * removal, and scheduling a content save here would race it on the same
   * version.
   */
  function handleMediaDetached(mediaId: string) {
    const text = storyContentText(content);
    const stripped = removeMediaEmbeds(text, mediaId);
    if (stripped === text) return;
    const next = markdownToStoryContent(stripped);
    setContent(next);
    // The editor is uncontrolled (see story-content-editor.tsx) -- without
    // this imperative resync the visible document would keep the token and
    // the next keystroke would put it straight back into the snapshot.
    richTextEditorRef.current?.replaceContent(next);
  }

  /**
   * Adding or removing a tag is a discrete action, not typing, so each one
   * saves immediately on the queue's own "tags" slot (the queue coalesces a
   * burst of them rather than racing). A tag the contributor typed that
   * names an existing lookup row is sent as a reference to that row -- and
   * set_revision_tags() re-does that resolution, the deduplication, and the
   * 20-tag cap server-side regardless of what this client sends.
   */
  function saveTags(next: RevisionTagSelection[]) {
    setSaving(true);
    queue.enqueue("tags", async () => {
      const result = await setTagsAction(
        revisionId,
        versionRef.current,
        next.map((tag) =>
          tag.id ? { id: tag.id } : { customLabel: tag.name },
        ),
      );
      if (result.ok) {
        versionRef.current += 1;
        bumpVersion();
        setLastSavedAt(Date.now());
      } else {
        throw new Error(result.error);
      }
    });
  }

  function changeTags(next: RevisionTagSelection[]) {
    setSelectedTags(next);
    saveTags(next);
  }

  /**
   * The expense breakdown is the one thing on this form that is BOTH kinds
   * of edit at once, which is why it gets its own handling rather than
   * reusing either existing path.
   *
   * Adding or removing a category row is discrete, like a tag. But typing
   * "2000" into an amount box passes through "2", "20" and "200" first --
   * that is typing, like the title. Treating the whole thing as discrete
   * would fire four saves for one number; folding it into scheduleSave()
   * would drag the entire title/body/dates payload along with every
   * keystroke in an amount box.
   *
   * So: debounced like typing, but enqueued on its OWN "expenses" slot.
   * The mutation queue coalesces per slot, so a burst of keystrokes
   * collapses into a single call of the latest value, and being off the
   * "fields" slot means it can neither delay a body autosave nor collide
   * with the editorial import-apply, which deliberately owns that slot for
   * its destructive replace.
   *
   * `versionRef.current += 1` (not the server's returned version) for the
   * same reason as saveTags/saveLocations: set_revision_expenses() returns
   * void and bumps stories.version by exactly 1 on success.
   */
  const expenseDebounceHandle = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  function saveExpenses(next: ExpenseDraftRow[]) {
    if (expenseDebounceHandle.current) {
      clearTimeout(expenseDebounceHandle.current);
    }
    setSaving(true);
    expenseDebounceHandle.current = setTimeout(() => {
      // Rows with an empty/part-typed amount are dropped here rather than
      // stored as a confident 0 -- see expenseRowsToPayload()'s own
      // comment, and the same rule applied again inside the RPC.
      const payload = expenseRowsToPayload(next);
      queue.enqueue("expenses", async () => {
        const result = await setExpensesAction(
          revisionId,
          versionRef.current,
          payload,
        );
        if (result.ok) {
          versionRef.current += 1;
          bumpVersion();
          setLastSavedAt(Date.now());
        } else {
          throw new Error(result.error);
        }
      });
    }, FIELDS_SAVE_DEBOUNCE_MS);
  }

  /**
   * Adding, removing or retyping a breakdown row also refreshes the headline
   * total -- but only while the total is still FOLLOWING the breakdown.
   *
   * The two numbers stay independent in the database on purpose: a partial
   * breakdown ("I know what my flights and my van cost, not my groceries")
   * is the normal case, and the total is what /stories' cost-band filter
   * reads, so a partial breakdown silently overwriting a real total would
   * file the story under a band its author never claimed. So: auto-fill by
   * default, and the moment a contributor types their own total, it is
   * theirs and this stops touching it (`expenseTotalMode`). "Use the
   * breakdown total" in the UI below hands it back.
   *
   * Both writes are safe to fire together: MutationQueue runs every slot
   * strictly one at a time in scheduling order (see mutation-queue.ts), so
   * the debounced "fields" save always observes the version the "expenses"
   * save produced rather than racing it.
   */
  function changeExpenses(next: ExpenseDraftRow[]) {
    setExpenseRows(next);
    saveExpenses(next);
    if (expenseTotalMode !== "auto") return;
    const nextTotal = breakdownTotalDollars(next);
    setExpenseDollars(nextTotal);
    scheduleSave({ expenseDollars: nextTotal });
  }

  /**
   * A story that already had a breakdown but no total -- every story
   * written before the total started following the breakdown -- would
   * otherwise sit on an empty total until someone happened to retype a row,
   * because changeExpenses() is the only thing that fills it.
   *
   * Reconciled ONCE, on mount, and only when it would actually change
   * something: auto mode, a breakdown that parses to a real figure, and a
   * stored total that disagrees. Deliberately a write rather than a
   * display-only derivation -- showing $1,700 in a box whose saved value is
   * still empty would be the editor lying about what the story says, and
   * the cost-band filter reads the stored number, not the rendered one.
   */
  /**
   * A story that already had a breakdown but no total -- every story
   * written before the total started following the breakdown -- would
   * otherwise never persist one, because changeExpenses() is the only
   * other thing that fills it.
   *
   * Reconciled ONCE, on mount, and only when it would actually change
   * something: auto mode, a breakdown that parses to a real figure, and a
   * stored total that disagrees. Deliberately a write rather than a
   * display-only derivation -- showing $1,700 in a box whose saved value is
   * empty would be the editor lying about what the story says, and the
   * cost-band filter reads the stored number, not the rendered one.
   *
   * The DISPLAY is handled by expenseDollars' own initial state (above), so
   * nothing is set here -- setState synchronously inside an effect triggers
   * cascading renders, which the React Compiler rejects outright. All this
   * does is make the stored value catch up with what is already on screen,
   * on a timeout so the save is scheduled rather than run during commit.
   */
  const reconciledTotalRef = useRef(false);
  useEffect(() => {
    if (reconciledTotalRef.current) return;
    reconciledTotalRef.current = true;
    if (expenseTotalMode !== "auto") return;
    const derived = breakdownTotalDollars(expenseRows);
    if (derived === "" || derived === storedTotalDollars) return;
    const handle = setTimeout(
      () => scheduleSave({ expenseDollars: derived }),
      0,
    );
    return () => clearTimeout(handle);
    // Mount only: every later change goes through changeExpenses().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Hands the total back to the breakdown after a manual override. */
  function resyncExpenseTotal() {
    const nextTotal = breakdownTotalDollars(expenseRows);
    setExpenseTotalMode("auto");
    setExpenseDollars(nextTotal);
    scheduleSave({ expenseDollars: nextTotal });
  }

  function updateLocation(
    index: number,
    patch: Partial<(typeof locations)[number]>,
  ) {
    const next = locations.map((l, i) =>
      i === index ? { ...l, ...patch } : l,
    );
    setLocations(next);
    saveLocations(next);
  }

  /**
   * The other way in. Until this existed the ONLY way to create a location
   * row was a successful search match, so a contributor whose place the map
   * could not find had nothing to type into -- and the search's own failure
   * notice told them to "pick manually below", pointing at a list that was
   * empty in exactly that case.
   *
   * Deliberately starts with no region rather than defaulting to the first
   * one: a silent default would save "Auckland" for someone who never chose
   * it, and a wrong region recorded confidently is worse than an obviously
   * unfinished row. saveLocations() holds the row back until it is real.
   */
  function addManualLocation() {
    setLocationSearchNotice(null);
    setLocations([
      ...locations,
      {
        // No regionId -- the discriminant the render below, saveLocations()
        // and the render use to tell a manual (typed-region)
        // row from a curated one. Starts as an empty string, not null, so
        // typing immediately updates a real string rather than replacing a
        // null.
        regionId: null,
        customRegionLabel: "",
        destinationId: null,
        customDestinationLabel: null,
        sortOrder: locations.length,
      },
    ]);
  }

  function removeLocation(index: number) {
    const next = locations
      .filter((_, i) => i !== index)
      .map((l, i) => ({ ...l, sortOrder: i }));
    setLocations(next);
    saveLocations(next);
  }

  /**
   * A manually-added row starts with NO region, curated or typed (see
   * addManualLocation), and revisionLocationSchema requires exactly one of
   * regionId/customRegionLabel -- so a half-filled row would fail
   * validation and take the whole autosave down with it. Incomplete rows
   * are therefore held in local state only and dropped here, with
   * sortOrder renumbered over what actually gets sent so the saved order
   * has no gaps. The row becomes real the moment a region is chosen or
   * typed. A typed row's label is trimmed here too, so "  " alone still
   * reads as incomplete rather than saving whitespace.
   */
  function saveLocations(next: typeof locations) {
    const complete = next
      .filter((l) => l.regionId || l.customRegionLabel?.trim())
      .map((l, i) => ({
        ...l,
        customRegionLabel: l.regionId
          ? null
          : (l.customRegionLabel?.trim() ?? null),
        sortOrder: i,
      }));
    setSaving(true);
    queue.enqueue("locations", async () => {
      const result = await setLocationsAction(
        revisionId,
        versionRef.current,
        complete,
      );
      if (result.ok) {
        versionRef.current += 1;
        bumpVersion();
        setLastSavedAt(Date.now());
      } else {
        throw new Error(result.error);
      }
    });
  }

  function handleLocationMatch(match: LocationMatch | null, label: string) {
    if (!match) {
      setLocationSearchNotice(
        label
          ? t("fields.unmatchedPlaceNamed", {
              label,
              country: resolvedCountryName,
            })
          : t("fields.unmatchedPlace", { country: resolvedCountryName }),
      );
      return;
    }
    const isDuplicate = locations.some(
      (l) =>
        l.regionId === match.regionId &&
        l.destinationId === match.destinationId &&
        (l.customDestinationLabel ?? null) ===
          (match.customDestinationLabel ?? null),
    );
    if (isDuplicate) {
      setLocationSearchNotice(`"${label}" is already in the list below.`);
      return;
    }
    setLocationSearchNotice(null);
    const next = [
      ...locations,
      {
        regionId: match.regionId,
        customRegionLabel: null,
        destinationId: match.destinationId,
        customDestinationLabel: match.customDestinationLabel,
        sortOrder: locations.length,
      },
    ];
    setLocations(next);
    saveLocations(next);
  }

  // Live completeness, recomputed on every render from the same state the
  // autosave sends. Deliberately mirrors the preview page's
  // `missingRequirements` list rather than inventing a second standard --
  // a tick here must mean the same thing as "the submit panel will not
  // complain about this". Photos and Trip are genuinely optional: they tick
  // when filled, but their absence never blocks anything.
  const contentFilled = Boolean(storyContentText(content).trim());
  // The starter card (below) reuses the same "is there anything here yet"
  // answer, from the same `content` state the tick uses, so the card and the
  // tick can never disagree about emptiness.
  const outline = useMemo(
    () => outlineMarkdown(getStoryStarters(locale).outline),
    [locale],
  );
  // Dates OR any money: a contributor who filled in a full budget but no
  // dates was previously shown an unticked Trip step, which reads as "you
  // haven't done this" about a step they had just done. Both halves of the
  // step are optional, so either one filled means it has been visited.
  // Derived from what is already on screen -- no state, no save, no column.
  // A year-only story has no range to divide by, so it passes null and the
  // readout stays hidden rather than guessing.
  const perMonth = useMemo(
    () =>
      expensePerMonth({
        startDate: dateMode === "range" ? tripStartDate : null,
        endDate: dateMode === "range" ? tripEndDate : null,
        totalCents: expenseDollars
          ? Math.round(Number(expenseDollars) * 100)
          : null,
      }),
    [dateMode, tripStartDate, tripEndDate, expenseDollars],
  );

  // Feeds the donut from the SAME rows the list writes, through the same
  // parse the save path uses -- the figure and the numbers beside it read
  // one source, so they cannot disagree while a row is half-typed.
  const donutRows = useMemo(
    () =>
      expenseRowsToPayload(expenseRows).map((row) => ({
        // A typed row carries its own label; a curated one is looked up by
        // id. Matching on categoryId alone would collapse every typed row
        // onto the first one, since they all share a null id.
        label:
          row.customLabel ??
          expenseRows.find(
            (r) => r.categoryId !== null && r.categoryId === row.categoryId,
          )?.name ??
          "Other",
        cents: row.amountNzdCents,
      })),
    [expenseRows],
  );

  // Step 1 ticks on the title alone: the trip dates beside it are optional,
  // so leaving them empty must not make step 1 look unfinished.
  const expensesFilled = Boolean(expenseDollars.trim()) || donutRows.length > 0;
  const doneSteps: StoryStepId[] = (
    [
      [Boolean(title.trim()), "title"],
      [contentFilled, "story"],
      [initialMedia.length > 0, "photos"],
      [expensesFilled, "expenses"],
      // Tags only: locations are optional (lib/story/steps.ts), so an
      // empty location list must not leave this step looking unfinished.
      [selectedTags.length > 0, "places"],
    ] as const
  )
    .filter(([filled]) => filled)
    .map(([, id]) => id);

  // Exactly the list the preview page's submit gate uses -- same function,
  // so the editor can never invite a contributor forward into a step that
  // will immediately refuse them.
  const missingRequirements = missingStoryRequirements({
    title,
    hasContent: contentFilled,
    tagCount: selectedTags.length,
  });
  const canReview = missingRequirements.length === 0;

  const isLastEditingStep = stepIndex === STORY_STEPS.length - 2;
  const previousStep = stepIndex > 0 ? STORY_STEPS[stepIndex - 1] : null;
  const nextStep =
    stepIndex < STORY_STEPS.length - 2 ? STORY_STEPS[stepIndex + 1] : null;

  return (
    <>
      {/* Sticky, so the progress bar, the save state and Preview stay put
          while a long step (the story body, the photo grid) scrolls under
          them. The offset is the site header's own min-height (76px,
          components/site-header.tsx) plus the top safe-area inset the header
          pads itself with in the installed iPhone app; the header is sticky
          at top-0; z-30 keeps
          this under that header's z-40 rather than fighting it.

          It sits OUTSIDE the max-w-3xl column on purpose, rather than
          inside it bleeding out with -mx-4. A narrow measure is right for
          reading and for form fields; it is not a rule the progress rail
          has to obey, and obeying it is what left the rail with 720px for
          seven labels that wanted 807 -- unfittable at any viewport,
          because the cap does not grow. Widening to max-w-5xl from `lg`
          gives the rail ~976px and the labels came back
          (components/story/story-steps.tsx). Below `lg` this lands at
          exactly the old geometry: max-w-3xl, same px-4/sm:px-6, a bar the
          full width of the column. */}
      <div
        // The editor toolbar sticks beneath this bar, measured live
        // (components/story/editor/sticky-toolbar.ts).
        data-sticky-chrome=""
        className="sticky top-[calc(76px+env(safe-area-inset-top))] z-30 border-b border-border-subtle bg-background"
      >
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              {isNewStory ? t("newStory") : t("editStory")}
            </h1>
            <div className="flex items-center gap-3 text-sm">
              <SaveStatus saving={saving} lastSavedAt={lastSavedAt} />
              <Link
                href={`/stories/${storyId}/preview`}
                className="journiq-button bg-accent text-sm text-accent-foreground"
              >
                {t("preview")}
              </Link>
            </div>
          </div>
          <div className="py-3">
            <StoryStepProgress
              currentStep={step}
              doneSteps={doneSteps}
              onSelect={goToStep}
              // "Review & submit" is a different route, reachable only by
              // the button at the end of step 5. Clicking its circle here
              // used to set an in-page step with no section to render -- a
              // blank screen. Locking it also makes the flow explicit: you
              // leave the editor deliberately, not by mis-clicking a dot.
              lockedSteps={REVIEW_STEP_LOCK}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {conflict && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
          >
            This draft changed elsewhere (perhaps in another tab). Your edits on
            this page are still here, but saving is paused —{" "}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="underline underline-offset-2"
            >
              reload to continue
            </button>
            .
          </div>
        )}
        {saveError && !conflict && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {saveError === SAVE_FAILED ? t("save.failed") : saveError}
          </p>
        )}

        {/* One heading for the whole timeline rather than one per step: it is
          the thing focus moves to on every step change, so it has to say
          which step you just landed on. tabIndex -1 makes it focusable
          without putting it in the tab order. Visually hidden since
          2026-12-01 (owner request): the step pill and the "Step 1 of 6 ·"
          line above already name the step on screen, so a big visible copy
          only cost height. Screen readers still land on it. */}
        <h2 ref={stepHeadingRef} tabIndex={-1} className="sr-only outline-none">
          {t(`stepLabels.${STORY_STEPS[stepIndex].id}` as never)}
        </h2>

        {/* The step's one-line hint ("Optional", "Where and what") in place
          of the old heading block. The Story step has none; its writing
          prompts chip sits on the "Story" label row instead. */}
        {step !== "story" && (
          <p className="mt-4 text-sm text-muted-foreground">
            {t(`stepHints.${STORY_STEPS[stepIndex].id}` as never)}
          </p>
        )}

        <div className="mt-4">
          <StepSection id="title" activeStep={step}>
            <div>
              <label htmlFor="edit-title" className="block text-sm font-medium">
                {t("fields.title")}
                <RequiredMark />
              </label>
              <input
                id="edit-title"
                type="text"
                value={title}
                maxLength={200}
                onChange={(e) => {
                  setTitle(e.target.value);
                  scheduleSave({ title: e.target.value });
                }}
                className="mt-1 w-full rounded-md border border-border-subtle px-3 py-2 dark:bg-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="edit-excerpt"
                className="block text-sm font-medium"
              >
                {t("fields.subtitle")}
              </label>
              <textarea
                id="edit-excerpt"
                value={excerpt}
                maxLength={500}
                rows={2}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  scheduleSave({ excerpt: e.target.value });
                }}
                className="mt-1 w-full rounded-md border border-border-subtle px-3 py-2 dark:bg-transparent"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {t("fields.subtitleHint")}
              </p>
            </div>

            {/* The trip dates used to be a step of their own. They now sit
              here, under the title, in their own soft panel: one screen
              covers "what is it called, and when was it", and the panel and
              its "Optional" tag keep it from reading as one more required
              field. Every handler is the same setState-then-scheduleSave
              pair as before, so autosave is unchanged. */}
            <div className="relative rounded-2xl border border-border-subtle bg-surface-muted/40 p-4 sm:p-5">
              <span className="absolute top-4 right-4 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:top-5 sm:right-5">
                {t("tripDates.optional")}
              </span>
              <TripDateField
                mode={dateMode}
                startDate={tripStartDate}
                endDate={tripEndDate}
                year={tripYear}
                onModeChange={(next) => {
                  setDateMode(next);
                  scheduleSave({ dateMode: next });
                }}
                onStartDateChange={(value) => {
                  setTripStartDate(value);
                  scheduleSave({ tripStartDate: value });
                }}
                onEndDateChange={(value) => {
                  setTripEndDate(value);
                  scheduleSave({ tripEndDate: value });
                }}
                onYearChange={(value) => {
                  setTripYear(value);
                  scheduleSave({ tripYear: value });
                }}
              />
            </div>
          </StepSection>

          <StepSection id="story" activeStep={step}>
            {showContentImport && (
              <ContentImportPanel
                onApply={applyImportedContent}
                disabled={applyingImport}
              />
            )}
            <div>
              <span className="block text-sm font-medium">
                Story
                <RequiredMark />
              </span>
              {/* Above the editor, never beside it: on a phone there is no
                  beside. Only shown once the light bulb by the step heading
                  is pressed; "Hide" closes it again. */}
              {startersOpen && (
                <StoryStartersCard
                  id={STARTERS_CARD_ID}
                  storyId={storyId}
                  bodyIsEmpty={!contentFilled}
                  onHide={() => setStartersOpen(false)}
                  onWriteAbout={(heading) =>
                    richTextEditorRef.current?.insertHeading(heading)
                  }
                  onInsertOutline={() =>
                    richTextEditorRef.current?.insertOutline()
                  }
                />
              )}
              <div className="mt-1">
                <StoryContentEditor
                  ref={richTextEditorRef}
                  outline={outline}
                  // Writing prompts are opt-in: the card above the editor
                  // stays shut until this bulb, in the formatting toolbar,
                  // is pressed. The toolbar is sticky, so opening it from
                  // further down scrolls the card into view.
                  // Only on this step: every StepSection stays mounted.
                  toolbarEnd={
                    step === "story" ? (
                      <button
                        type="button"
                        aria-expanded={startersOpen}
                        aria-controls={STARTERS_CARD_ID}
                        aria-label={t("starters.toggle")}
                        title={t("starters.toggle")}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const opening = !startersOpen;
                          setStartersOpen(opening);
                          if (!opening) return;
                          requestAnimationFrame(() => {
                            const reduce = window.matchMedia?.(
                              "(prefers-reduced-motion: reduce)",
                            ).matches;
                            document
                              .getElementById(STARTERS_CARD_ID)
                              ?.scrollIntoView?.({
                                block: "nearest",
                                behavior: reduce ? "auto" : "smooth",
                              });
                          });
                        }}
                        className={`press flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                          startersOpen
                            ? "bg-accent/15 text-accent"
                            : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                        }`}
                      >
                        <LightBulbIcon aria-hidden className="h-5 w-5" />
                      </button>
                    ) : undefined
                  }
                  initialContent={initialContentJson}
                  onChange={(blocks) => {
                    setContent(blocks);
                    scheduleSave({ content: blocks });
                  }}
                />
              </div>
            </div>
          </StepSection>

          <StepSection id="photos" activeStep={step}>
            <div>
              {/* No heading or hint paragraph of its own: the one-line step
                hint above ("Optional · Shown as a gallery…") says it, and
                the panel below opens with its own "N photos" summary. */}
              <div>
                <ImageUploadManager
                  storyId={storyId}
                  revisionId={revisionId}
                  initialMedia={initialMedia}
                  versionRef={versionRef}
                  queue={queue}
                  onVersionBumped={bumpVersion}
                  inlineMediaIds={inlineMediaIds}
                  onMediaDetached={handleMediaDetached}
                  imageLimit={imageLimit}
                />
              </div>
            </div>
          </StepSection>

          {/* Expenses is its own step, not a panel inside Trip. It carries two
            inputs, a derived per-month line, a repeating category list and a
            figure -- more than the Trip step could hold without burying the
            dates above it. Steps are freely clickable and this one is
            optional, so promoting it costs a contributor who does not care
            about money exactly one click past it. */}
          <StepSection id="expenses" activeStep={step}>
            {/* Inputs left, figure right, from `lg` only; below that the
              figure follows the list it describes (Engineering Rule 18). */}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
              <div className="min-w-0">
                <label
                  htmlFor="edit-expense"
                  className="block text-sm font-semibold"
                >
                  {t("fields.totalExpenses", {
                    currency: currencyLabel(currency, locale),
                  })}
                </label>
                <input
                  id="edit-expense"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={expenseDollars}
                  onChange={(e) => {
                    // Typing here claims the number: the breakdown stops
                    // overwriting it until "Use breakdown total" below
                    // hands it back.
                    setExpenseTotalMode("manual");
                    setExpenseDollars(e.target.value);
                    scheduleSave({ expenseDollars: e.target.value });
                  }}
                  className="mt-1.5 w-44 rounded-xl border border-border-subtle px-3 py-2.5 text-lg font-semibold tabular-nums dark:bg-transparent"
                />

                {/* At most one short line under the total: where the number
                  came from, a way to take the breakdown's back, and the
                  derived per-month figure. Tidied 2026-12-01 (owner: too
                  much text). The per-month figure is derived, never stored,
                  and silent unless the trip dates on step 1 make it
                  meaningful (lib/story/expense-per-month.ts). */}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {expenseTotalMode === "auto" && donutRows.length > 0 && (
                    <span>{t("expenses.autoTotal")}</span>
                  )}
                  {/* Only offered when it would actually change something. */}
                  {expenseTotalMode === "manual" &&
                    donutRows.length > 0 &&
                    breakdownTotalDollars(expenseRows) !== expenseDollars && (
                      <button
                        type="button"
                        onClick={resyncExpenseTotal}
                        className="font-medium text-accent underline-offset-2 hover:underline"
                      >
                        {t("expenses.useBreakdownTotal", {
                          amount: formatMoneyCents(
                            Math.round(
                              Number(breakdownTotalDollars(expenseRows) || 0) *
                                100,
                            ),
                            currency,
                            locale,
                          ),
                        })}
                      </button>
                    )}
                  {perMonth.kind === "ok" && (
                    <span>
                      ≈{" "}
                      <strong className="font-semibold text-foreground/80">
                        {formatMoneyCents(
                          perMonth.perMonthCents,
                          currency,
                          locale,
                        )}
                      </strong>
                      /mo · {formatMonths(perMonth.months)} mo
                    </span>
                  )}
                </div>

                {/* Subordinate to the total above: that number is what the
                  story is filed under (and what /stories' cost-band filter
                  reads). Nothing ties the two together -- see
                  expense-breakdown.tsx. */}
                <ExpenseBreakdown
                  categories={expenseCategories}
                  rows={expenseRows}
                  totalExpenseDollars={expenseDollars}
                  currency={currency}
                  onChange={changeExpenses}
                />
              </div>

              {/* Reads the same rows the list writes, so it can never
                disagree with the numbers beside it. Only once there is
                something to draw: its empty state was a tall dashed box
                that only said "nothing yet". */}
              {donutRows.length > 0 && (
                <div className="nf-reveal min-w-0 lg:self-center">
                  <ExpenseDonut rows={donutRows} currency={currency} />
                </div>
              )}
            </div>
          </StepSection>

          <StepSection id="places" activeStep={step}>
            {/* No country picker here since 2026-11-18: the header's flag
                is where a contributor picks a country, and a new story
                takes it from there (newStoryCountry in
                lib/story/countries.ts). The places below are that
                country's regions. */}
            {/* Tidied 2026-12-01 (owner: easier to use, say that Google Maps
              links work). One search box that also takes a pasted Google
              Maps link, the places added so far as cards, and a quiet
              "add one yourself" fallback. */}
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold">
                {t("fields.locations")}
              </legend>
              <div className="mt-1.5">
                <LocationSearch
                  regions={countryRegions}
                  destinations={countryDestinations}
                  onMatch={handleLocationMatch}
                  countryCode={countryCode}
                  placeholderExample={tCountry(
                    `${countryMessageSegment(
                      isCountrySlug(countrySlug)
                        ? countrySlug
                        : DEFAULT_COUNTRY_SLUG,
                    )}.placeExample`,
                  )}
                />
                {locationSearchNotice && (
                  <p
                    role="status"
                    className="mt-1.5 text-xs text-amber-700 dark:text-amber-300"
                  >
                    {locationSearchNotice}
                  </p>
                )}
              </div>
              <ul className="mt-3 space-y-2">
                {locations.map((loc, i) => {
                  // No regionId means this row is the OTHER kind: a manual
                  // one, either just added (customRegionLabel === "") or
                  // loaded from a prior save with a typed region
                  // (customRegionLabel set). Rendered as two plain-text
                  // inputs and nothing else -- no dropdown, because the
                  // whole point of this row is that the curated list above
                  // didn't have what the contributor wanted (2026-10-14
                  // China entry: five seeded provinces is a much thinner
                  // list than NZ's sixteen regions, and "the region I want
                  // isn't in the list" turned out to be common there).
                  // A row that DID come from a region match (search or a
                  // prior save) keeps the select + town input exactly as
                  // before.
                  if (!loc.regionId) {
                    return (
                      <li key={i} className={LOCATION_CARD}>
                        <MapPinIcon
                          aria-hidden
                          className="mt-2.5 h-4 w-4 shrink-0 text-accent"
                        />
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            aria-label={t("fields.regionOrArea")}
                            value={loc.customRegionLabel ?? ""}
                            required
                            maxLength={120}
                            placeholder={t("fields.regionOrArea")}
                            onChange={(e) =>
                              updateLocation(i, {
                                customRegionLabel: e.target.value,
                              })
                            }
                            className={LOCATION_INPUT}
                          />
                          <input
                            type="text"
                            aria-label={t("fields.townOrPlace")}
                            value={loc.customDestinationLabel ?? ""}
                            maxLength={120}
                            placeholder={t("fields.townOrPlace")}
                            onChange={(e) =>
                              updateLocation(i, {
                                customDestinationLabel:
                                  e.target.value.trim() === ""
                                    ? null
                                    : e.target.value,
                              })
                            }
                            className={LOCATION_INPUT}
                          />
                        </div>
                        <RemoveLocationButton
                          label={t("fields.remove")}
                          onClick={() => removeLocation(i)}
                        />
                      </li>
                    );
                  }
                  return (
                    <li key={i} className={LOCATION_CARD}>
                      <MapPinIcon
                        aria-hidden
                        className="mt-2.5 h-4 w-4 shrink-0 text-accent"
                      />
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                        <select
                          aria-label={t("fields.region")}
                          value={loc.regionId}
                          onChange={(e) =>
                            updateLocation(i, {
                              regionId: e.target.value,
                              // Changing region invalidates a looked-up
                              // destination (it belongs to the old region,
                              // and a trigger enforces that), but NOT a
                              // typed one: a place name the contributor
                              // wrote is still theirs, and re-typing it
                              // would be a silly tax for fixing the region
                              // above it.
                              destinationId: null,
                            })
                          }
                          className={LOCATION_INPUT}
                        >
                          {countryRegions.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        {/* The town/place. Free text on purpose: `destinations`
                          holds a sample of New Zealand's towns, not a list of
                          them, so a picker here would keep failing the people
                          who worked somewhere small -- which is most of them.
                          Disabled when the search already matched a real
                          destination row, since that row is the better record
                          and the two are mutually exclusive in the database. */}
                        <input
                          type="text"
                          aria-label={t("fields.townOrPlace")}
                          value={
                            loc.destinationId
                              ? (countryDestinations.find(
                                  (d) => d.id === loc.destinationId,
                                )?.name ?? "")
                              : (loc.customDestinationLabel ?? "")
                          }
                          disabled={Boolean(loc.destinationId)}
                          maxLength={120}
                          placeholder={t("fields.townOrPlace")}
                          onChange={(e) =>
                            updateLocation(i, {
                              customDestinationLabel:
                                e.target.value.trim() === ""
                                  ? null
                                  : e.target.value,
                            })
                          }
                          className={`${LOCATION_INPUT} disabled:opacity-60`}
                        />
                      </div>
                      <RemoveLocationButton
                        label={t("fields.remove")}
                        onClick={() => removeLocation(i)}
                      />
                    </li>
                  );
                })}
              </ul>
              {/* The fallback when the map can't find it: quiet, one line. */}
              <button
                type="button"
                onClick={addManualLocation}
                className="press mt-2 inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border-subtle pr-3.5 pl-2.5 text-[13px] font-semibold text-foreground/85 hover:border-accent/50 hover:bg-accent/10"
              >
                <PlusIcon aria-hidden className="h-3.5 w-3.5 text-accent" />
                {t("fields.addLocationManually")}
              </button>
            </fieldset>

            <TagEditor
              selected={selectedTags}
              suggestions={tags}
              onChange={changeTags}
            />

            {/* "Note to editors" moved to the Review page (2026-12-01). Its
              value is still carried in this form's state and sent with every
              fields autosave (save_revision_draft writes all fields at
              once), so editing here never wipes a note written there. */}
          </StepSection>
        </div>

        {/* Says what is still missing, and takes you straight to it. Shown on
          the last editing step, where "Review & submit" is the next thing
          the contributor will reach for -- telling them there and then
          beats letting them arrive at step 6 and be turned away, which is
          what used to happen (the preview page has always had this gate;
          nothing pointed at it beforehand).

          role="status", not "alert": this is the standing state of the
          draft, not an event. It would be wrong to interrupt a screen
          reader with it on arrival. */}
        {isLastEditingStep && !canReview && (
          <div
            id={MISSING_REQUIREMENTS_ID}
            role="status"
            className="mt-8 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
          >
            <p className="font-medium">
              {t("missing.beforeSubmit", {
                list: missingRequirements
                  .map((r) => t(`requirements.${r.labelKey}` as never))
                  .join(t("missing.listSeparator")),
              })}
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {missingRequirements.map((requirement) => (
                <li key={requirement.labelKey}>
                  <button
                    type="button"
                    onClick={() => goToStep(requirement.step)}
                    className="rounded-md border border-amber-400 px-2.5 py-1 text-xs font-medium underline-offset-2 hover:underline dark:border-amber-700"
                  >
                    {t("missing.addOne", {
                      what: t(`requirements.${requirement.labelKey}` as never),
                    })}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Back / Next. On the last editing step, "Next" is a real link to
          the preview route -- the last step of the same timeline, and the
          only place submission is authorized (see story-steps.tsx).

          Pinned to the bottom of the screen (owner request 2026-12-01: at
          the end of a long step it was easy to miss). `sticky`, not
          `fixed`: it stays in the flow, so it never covers the last field
          once you reach the end, and needs no spacer. The tab bar is hidden
          on this screen, so the bottom edge is free; the bottom padding
          clears the home indicator. Full-bleed via the negative margins. */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex items-center justify-between gap-3 border-t border-border-subtle bg-background/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-6 sm:px-6 print:hidden">
          {previousStep ? (
            <button
              type="button"
              onClick={() => goToStep(previousStep.id)}
              className={NAV_SECONDARY}
            >
              {t("nav.back", {
                label: t(`stepLabels.${previousStep.id}` as never),
              })}
            </button>
          ) : (
            <Link href="/my-stories" className={NAV_SECONDARY}>
              {t("nav.backToMyStories")}
            </Link>
          )}

          {isLastEditingStep ? (
            canReview ? (
              <Link
                href={`/stories/${storyId}/preview`}
                className={NAV_PRIMARY}
              >
                {t("reviewAndSubmit")}
              </Link>
            ) : (
              // A real disabled <button>, not a styled-down <Link>: a link is
              // followable by keyboard and by middle-click whatever it looks
              // like, so styling alone would let exactly the people it is
              // meant to help walk into a page that refuses them. It keeps
              // its place in the tab order so the reason is reachable, and
              // aria-describedby points at the list of what is missing.
              <button
                type="button"
                disabled
                aria-describedby={MISSING_REQUIREMENTS_ID}
                className={`${NAV_PRIMARY} cursor-not-allowed opacity-45`}
              >
                {t("reviewAndSubmit")}
              </button>
            )
          ) : (
            nextStep && (
              <button
                type="button"
                onClick={() => goToStep(nextStep.id)}
                className={NAV_PRIMARY}
              >
                {t("nav.next", {
                  label: t(`stepLabels.${nextStep.id}` as never),
                })}
              </button>
            )
          )}
        </div>
      </div>
    </>
  );
}
