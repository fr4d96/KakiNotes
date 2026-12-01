"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  STORY_STEPS,
  REQUIRED_STORY_STEPS,
  type StoryStepId,
} from "@/lib/story/steps";

// Deliberately NOT re-exported from here. A Server Component importing a
// value through a "use client" module gets a client reference proxy rather
// than the value, so a convenience re-export would just reintroduce the
// "STORY_STEPS.find is not a function" bug one import hop further away.
// Server Components import the data straight from "@/lib/story/steps".

/**
 * Rail-only wording. Deliberately NOT in lib/story/steps.ts: this is a
 * layout concession, not story data -- the headings, the summary line and
 * every accessible name below still say the full `step.label`. Two entries
 * differ from it ("Places & tags" -> "Places", "Review & submit" ->
 * "Review"), and those two words are what bought the room to label all
 * seven steps at once; the rest are the same string.
 *
 * Typed as a total Record so adding a step to STORY_STEPS fails the build
 * here instead of silently rendering an unlabelled circle.
 */
// The rail's labels live in messages/<locale>.json at
// `editor.railLabels.<id>`. Deliberately SHORTER than STORY_STEPS' own
// ("Places", not "Places & tags"): the rail gives each step a narrow fixed
// column. Keyed by step id so a new step fails the build in both places.

export type StoryStepProgressProps = {
  currentStep: StoryStepId;
  /** Steps whose content is filled in. Drives the tick marks. */
  doneSteps: readonly StoryStepId[];
  /**
   * Per-step navigation. `onSelect` (in-page step switching) is for client
   * callers; `hrefs` (real navigation) is for the preview page, which is a
   * Server Component and so cannot hand a function across the boundary --
   * a plain object of strings serializes, a callback does not. Pass one.
   */
  onSelect?: (step: StoryStepId) => void;
  hrefs?: Partial<Record<StoryStepId, string>>;
  /**
   * Steps the bar shows but refuses to navigate to -- rendered as an inert
   * circle rather than a control, so it is neither clickable nor tabbable
   * and a screen reader is told why.
   *
   * The editor uses this for "Review & submit": that step is a different
   * ROUTE, and the only way in is step 5's own "Review & submit →" button.
   * Without the lock, clicking the 6th circle in the editor set an in-page
   * step that has no section to render -- a blank screen, which is the bug
   * this prop exists to close.
   */
  lockedSteps?: readonly StoryStepId[];
};

/**
 * Deliberately never LOCKS a later step. Every field autosaves on its own
 * as it changes, so there is no half-committed state a jump could corrupt,
 * and a contributor who wants to fix their title on step 5 should not have
 * to walk back through four screens to do it. The tick marks report
 * progress; they do not gate it. The real gate is still the preview page's
 * server-side `missingRequirements` check, which is the only thing that
 * decides whether the submit panel renders at all.
 */
export function StoryStepProgress({
  currentStep,
  doneSteps,
  onSelect,
  hrefs,
  lockedSteps,
}: StoryStepProgressProps) {
  const t = useTranslations("editor");
  const currentIndex = STORY_STEPS.findIndex((s) => s.id === currentStep);
  const done = new Set(doneSteps);
  const locked = new Set(lockedSteps);

  // Keep the current pill in view when the row scrolls sideways (phones).
  // Scrolls the row only -- never the page, which scrollIntoView would.
  const railRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    const item = rail?.querySelector<HTMLElement>("[data-current]"); // offsetLeft is relative to the rail: it is `relative`.
    if (!rail || !item || rail.scrollWidth <= rail.clientWidth) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    rail.scrollTo?.({
      left: item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [currentStep]);

  // "current" and "done" are independent, not two values of one enum: the
  // step you are standing on still needs to tell you whether what you just
  // typed counts. Collapsing them (current wins, so the tick disappears the
  // moment you are on that step) means you only ever see a step tick after
  // you have already left it -- exactly when the feedback is useless.
  function stateOf(id: StoryStepId, index: number) {
    return {
      isCurrent: id === currentStep,
      isDone: done.has(id),
      isPast: index < currentIndex,
    };
  }

  function labelFor(id: StoryStepId, index: number) {
    const { isCurrent, isDone } = stateOf(id, index);
    const parts = [
      isCurrent && t("progress.state.current"),
      isDone
        ? t("progress.state.done")
        : REQUIRED_STORY_STEPS.includes(id)
          ? t("progress.state.stillNeeded")
          : null,
      locked.has(id) && t("progress.state.notAvailable"),
    ].filter(Boolean);
    const values = {
      index: index + 1,
      total: STORY_STEPS.length,
      label: t(`stepLabels.${id}` as never),
    };
    // Two messages rather than one with an optional clause: the bracketed
    // state list is punctuation a translator has to be able to move, and
    // the separator between states differs by language ("、" in Chinese).
    return parts.length
      ? t("progress.stepOfNamedWithState", {
          ...values,
          state: parts.join(t("progress.stateSeparator")),
        })
      : t("progress.stepOfNamed", values);
  }

  // A shared inner face so the <button> and <Link> branches below can never
  // drift apart visually. Every step is a labelled pill at EVERY width: the
  // earlier bare numbered circles left phone users guessing which number was
  // which section (owner feedback 2026-12-01). The row scrolls sideways on a
  // phone instead, and keeps the current step in view (see the effect below).
  function Face({ id, index }: { id: StoryStepId; index: number }) {
    const { isCurrent, isDone } = stateOf(id, index);
    return (
      <>
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
            isCurrent
              ? "bg-accent-foreground/20 text-accent-foreground"
              : isDone
                ? "bg-accent text-accent-foreground"
                : "border border-border-subtle text-muted-foreground"
          }`}
        >
          {isDone ? (
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
              <path
                d="M2.5 6.2 5 8.5l4.5-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            index + 1
          )}
        </span>
        <span aria-hidden="true" className="whitespace-nowrap">
          {t(`railLabels.${id}` as never)}
        </span>
      </>
    );
  }

  const doneCount = STORY_STEPS.filter((s) => done.has(s.id)).length;

  return (
    <nav aria-label={t("progress.navLabel")} className="w-full">
      {/* Summary line: where you are, and how much is filled in. */}
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-xs font-medium text-muted-foreground">
          {t("progress.stepOf", {
            index: currentIndex + 1,
            total: STORY_STEPS.length,
          })}
          <span className="text-foreground">
            {" "}
            · {t(`stepLabels.${STORY_STEPS[currentIndex].id}` as never)}
          </span>
        </p>
        <p
          aria-hidden="true"
          className="shrink-0 text-xs font-medium text-muted-foreground"
        >
          {t("progress.doneCount", {
            done: doneCount,
            total: STORY_STEPS.length,
          })}
        </p>
      </div>

      {/* At-a-glance progress: one segment per step. Decorative -- each
          step's state is in its pill's accessible name below. */}
      <div aria-hidden="true" className="mt-2 flex gap-1">
        {STORY_STEPS.map((step, index) => {
          const { isCurrent, isDone } = stateOf(step.id, index);
          return (
            <span
              key={step.id}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                isDone
                  ? "bg-accent"
                  : isCurrent
                    ? "bg-accent/45"
                    : "bg-border-subtle"
              }`}
            />
          );
        })}
      </div>

      {/* The pills. Sideways scroll on narrow screens (scrollbar hidden,
          edges faded); the padding gives the focus ring and hit-slop room
          that overflow-x-auto would otherwise clip. */}
      <ol
        ref={railRef}
        className="nf-scroll-x relative -mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4 py-1.5 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-16px),transparent)]"
      >
        {STORY_STEPS.map((step, index) => {
          const { isCurrent, isDone } = stateOf(step.id, index);
          const inner = <Face id={step.id} index={index} />;
          const shared = `press relative inline-flex h-9 items-center gap-1.5 rounded-full border pr-3.5 pl-2 text-[13px] font-semibold outline-none transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
            isCurrent
              ? "border-accent bg-accent text-accent-foreground shadow-sm"
              : isDone
                ? "border-accent/35 bg-accent/10 text-foreground hover:bg-accent/15"
                : "border-border-subtle text-muted-foreground hover:bg-surface-muted"
          }`;
          const href = hrefs?.[step.id];
          const isLocked = locked.has(step.id);

          return (
            <li
              key={step.id}
              data-current={isCurrent || undefined}
              className="shrink-0"
            >
              {isLocked ? (
                // A plain <span>, not a disabled <button>: there is nothing
                // to activate here, so it should not be in the tab order at
                // all. `title` gives a pointer user the same explanation the
                // accessible name already carries.
                <span
                  aria-label={labelFor(step.id, index)}
                  title={t("steps.lockedHint")}
                  className={`${shared} cursor-not-allowed opacity-45`}
                >
                  {inner}
                </span>
              ) : href ? (
                <Link
                  href={href}
                  aria-label={labelFor(step.id, index)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={shared}
                >
                  {inner}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelect?.(step.id)}
                  aria-label={labelFor(step.id, index)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={shared}
                >
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
