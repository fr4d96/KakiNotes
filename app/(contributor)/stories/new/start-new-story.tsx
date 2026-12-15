"use client";

import { useActionState, useId, useState, type Ref } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BackLink } from "@/components/back-link";
import { ChevronIcon } from "@/components/icons";
import {
  COUNTRY_FLAGS,
  COUNTRY_SLUGS,
  countryMessageSegment,
  isCountrySlug,
  type CountrySlug,
} from "@/lib/story/countries";
import { useCurrentCountry } from "@/lib/story/use-current-country";
import { StoryLimitNotice } from "@/components/plans/story-limit-notice";
import type { StoryLimitState } from "@/lib/plans/limits";
import { createDraftAction, type NewStoryFormState } from "./actions";

const initialState: NewStoryFormState = {};

const MAX_TITLE_LENGTH = 200;

/**
 * Asks for a real title BEFORE any draft row exists.
 *
 * This deliberately replaces the previous zero-click behavior, where
 * visiting /stories/new fired createDraftAction() from a mount effect with
 * a hardcoded "Untitled story" and redirected straight into the editor.
 * That created a story on every visit -- including accidental ones -- and
 * every such story carried a placeholder title that had to be noticed and
 * cleaned up later, in My Stories, in the delete-empty-draft flow, and in
 * the editor's own required-Title field. A title is the one thing a
 * contributor always already has in mind when they click "New Story", so
 * asking for it is the cheapest possible gate and it means no untitled
 * draft is ever written.
 *
 * Nothing is created until submit. `createDraftAction` still owns the whole
 * server side unchanged -- auth, createDraftSchema validation (title
 * trimmed, 1-200 chars), the contributor-identity error, and the
 * `redirect()` into /stories/:id/edit on success. Submitting through
 * `<form action={formAction}>` (rather than calling the action from an
 * effect, as before) is what lets that redirect navigate normally and what
 * makes a double-submit impossible: `pending` disables the button, and
 * there is no Strict-Mode double-invoke to guard with a ref any more.
 *
 * The PDF import option still lives at /stories/new/import
 * (pdf-import-picker.tsx), which has always asked for a title first too --
 * the two entry points now behave the same way.
 */
export function StartNewStory({
  defaultCountrySlug,
  limitState = { kind: "ok" },
}: {
  /** From `?country=` (page or pop-up link); preselects the Country choice when valid. */
  defaultCountrySlug?: string;
  /**
   * Where the viewer stands against the free story limit (from get_my_plan,
   * server-side). At "reached" the form is blocked with the friendly
   * message instead of letting the database's refusal surface as an error.
   */
  limitState?: StoryLimitState;
}) {
  const t = useTranslations("newStory");

  return (
    <div className="mx-auto max-w-md px-4 pt-4 pb-12 sm:px-6 sm:py-16">
      <div className="flex items-center gap-3">
        <BackLink />
        <h1 className="text-2xl font-semibold tracking-tight max-md:sr-only sm:text-3xl">
          {t("title")}
        </h1>
      </div>
      <NewStoryForm
        defaultCountrySlug={defaultCountrySlug}
        limitState={limitState}
        autoFocus
        className="mt-6"
      />
    </div>
  );
}

/**
 * The title form itself: the story-limit notice, the Country dropdown, Title,
 * Start writing and the PDF import link. Shared by the /stories/new page and the New story pop-up
 * (new-story-popup.tsx), so both create a draft exactly the same way.
 */
export function NewStoryForm({
  defaultCountrySlug,
  limitState = { kind: "ok" },
  autoFocus = false,
  titleRef,
  className = "",
}: {
  defaultCountrySlug?: string;
  limitState?: StoryLimitState;
  /** Page only: the pop-up focuses the box itself, inside the tap. */
  autoFocus?: boolean;
  titleRef?: Ref<HTMLInputElement>;
  className?: string;
}) {
  const t = useTranslations("newStory");
  const tCommon = useTranslations("common");
  const tCountry = useTranslations("countryContent");
  // Preselected country: the link's/page's ?country= when valid, else the
  // current one (the page's own, or the one remembered on this device). The
  // contributor can change it; the dropdown submits `country`, which
  // createDraftAction re-validates server-side (Rule 2).
  const currentCountry = useCurrentCountry();
  const [country, setCountry] = useState<CountrySlug>(
    defaultCountrySlug && isCountrySlug(defaultCountrySlug)
      ? defaultCountrySlug
      : currentCountry,
  );
  // The example title names a place in the selected country -- a China story
  // shouldn't be prompted with a New Zealand kiwifruit job.
  const placeholderSegment = countryMessageSegment(country);
  const [state, formAction, pending] = useActionState(
    createDraftAction,
    initialState,
  );
  const [title, setTitle] = useState("");
  // The page and the (closed) pop-up can both be on screen: unique ids.
  const titleId = useId();
  const countryId = useId();

  const trimmedLength = title.trim().length;
  const limitReached = limitState.kind === "reached";
  const canSubmit = trimmedLength > 0 && !pending && !limitReached;

  return (
    <div className={className}>
      {limitState.kind !== "ok" && limitState.kind !== "unlimited" && (
        <div className="mb-5">
          <StoryLimitNotice state={limitState} />
        </div>
      )}

      <form action={formAction} className="space-y-5" noValidate>
        <div>
          <label htmlFor={countryId} className="block text-sm font-medium">
            {t("countryLabel")}
          </label>
          {/* A native select as wide as the pop-up and shaped like the
              Title box below it (owner: a chip-width dropdown felt off), with
              our own chevron. An iPhone still opens the system picker wheel.
              text-base (16px) keeps iOS from zooming the page on focus. */}
          <div className="relative mt-1">
            <select
              id={countryId}
              name="country"
              value={country}
              onChange={(e) => {
                const next = e.target.value;
                if (isCountrySlug(next)) setCountry(next);
              }}
              disabled={limitReached}
              className="h-11 w-full cursor-pointer appearance-none rounded-md border border-border-subtle bg-transparent pr-9 pl-3 text-base text-foreground disabled:cursor-default disabled:opacity-60"
            >
              {COUNTRY_SLUGS.map((slug) => (
                <option key={slug} value={slug}>
                  {`${COUNTRY_FLAGS[slug]} ${tCountry(`${countryMessageSegment(slug)}.name`)}`}
                </option>
              ))}
            </select>
            <ChevronIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 rotate-90 text-foreground/55"
            />
          </div>
        </div>
        <div>
          <label htmlFor={titleId} className="block text-sm font-medium">
            {t("titleLabel")}
            <span className="text-destructive">
              <span aria-hidden="true"> *</span>
              <span className="sr-only">{tCommon("requiredSuffix")}</span>
            </span>
          </label>
          <input
            id={titleId}
            name="title"
            type="text"
            required
            ref={titleRef}
            autoFocus={autoFocus && !limitReached}
            disabled={limitReached}
            maxLength={MAX_TITLE_LENGTH}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tCountry(
              `${placeholderSegment}.newStoryTitlePlaceholder`,
            )}
            className="mt-1 w-full rounded-md border border-border-subtle px-3 py-2 dark:bg-transparent"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {trimmedLength}/{MAX_TITLE_LENGTH}
          </p>
        </div>

        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="press min-h-11 w-full rounded-full bg-accent px-3 py-2 text-accent-foreground hover:opacity-90 disabled:opacity-60"
        >
          {pending ? t("starting") : t("startWriting")}
        </button>

        {!limitReached && (
          <p className="text-sm text-muted-foreground">
            {t("havePdf")}{" "}
            <Link
              href="/stories/new/import"
              className="press relative underline underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-3 before:content-['']"
            >
              {t("importInstead")}
            </Link>
            .
          </p>
        )}
      </form>
    </div>
  );
}
