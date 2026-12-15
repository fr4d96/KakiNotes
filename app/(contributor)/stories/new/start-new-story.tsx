"use client";

import { useActionState, useId, useState, type Ref } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BackLink } from "@/components/back-link";
import {
  DEFAULT_COUNTRY_SLUG,
  countryMessageSegment,
  isCountrySlug,
} from "@/lib/story/countries";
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
  /** From /stories/new's own `?country=`, already validated against COUNTRY_SLUGS. */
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
      <p className="mt-2 text-sm text-muted-foreground">{t("intro")}</p>
      <NewStoryForm
        defaultCountrySlug={defaultCountrySlug}
        limitState={limitState}
        autoFocus
        className="mt-8"
      />
    </div>
  );
}

/**
 * The title form itself: the story-limit notice, Title, Start writing and the
 * PDF import link. Shared by the /stories/new page and the New story pop-up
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
  // The example title names a place in the country this story will be
  // filed under -- a China story shouldn't be prompted with a New Zealand
  // kiwifruit job. New Zealand when no country was chosen.
  const placeholderSegment = countryMessageSegment(
    defaultCountrySlug && isCountrySlug(defaultCountrySlug)
      ? defaultCountrySlug
      : DEFAULT_COUNTRY_SLUG,
  );
  const [state, formAction, pending] = useActionState(
    createDraftAction,
    initialState,
  );
  const [title, setTitle] = useState("");
  // The page and the (closed) pop-up can both be on screen: unique ids.
  const titleId = useId();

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
        {defaultCountrySlug && (
          <input type="hidden" name="country" value={defaultCountrySlug} />
        )}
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
