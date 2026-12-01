"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { RevisionTagSelection } from "@/lib/story/contributor-queries";
import type { ActiveTag } from "@/lib/story/active-lookups";
import { MAX_TAGS_PER_REVISION, TAG_MAX_LENGTH } from "@/lib/validation/story";
import { CloseIcon, PlusIcon } from "@/components/icons";

/**
 * Tags are the platform's only story taxonomy (work types were retired
 * 2026-08-16), and a contributor may add as many as they like rather than
 * ticking a fixed list plus one "Other" box.
 *
 * Two ways in, deliberately kept apart (changed 2026-09-02, on a contributor
 * report that the old <datalist> "keeps showing a dropdown while I type"):
 *
 * - The TEXT BOX is for typing. It never opens, filters, or suggests
 *   anything -- type a label and press Enter (or comma, or "Add") and it
 *   becomes a removable chip. autoComplete="off" also stops the browser's
 *   own form-history popup, which was the other thing appearing over the
 *   field mid-sentence.
 * - The DROPDOWN BUTTON beside it is for browsing. Click it and the curated
 *   `tags` rows are listed to pick from; that list is never a ceiling on
 *   what can be entered.
 *
 * Everything enforced here is a fast, friendly mirror only:
 * set_revision_tags() independently resolves a typed label that names an
 * existing tag into a reference to that row, deduplicates case-insensitively,
 * and caps a revision at MAX_TAGS_PER_REVISION. The RPC is the boundary
 * (Engineering Rules 2/3); this component is the courtesy.
 */
export function TagEditor({
  selected,
  suggestions,
  onChange,
}: {
  selected: RevisionTagSelection[];
  suggestions: ActiveTag[];
  onChange: (next: RevisionTagSelection[]) => void;
}) {
  const t = useTranslations("editor.tags");
  const tCommon = useTranslations("common");
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const inputId = useId();
  const noticeId = useId();

  const atCap = selected.length >= MAX_TAGS_PER_REVISION;

  function addTag(rawLabel: string) {
    const label = rawLabel.trim().replace(/\s+/g, " ");
    if (!label) return;
    if (label.length > TAG_MAX_LENGTH) {
      setNotice(`Tags can be at most ${TAG_MAX_LENGTH} characters.`);
      return;
    }
    if (atCap) {
      setNotice(`You can add up to ${MAX_TAGS_PER_REVISION} tags to a story.`);
      return;
    }
    const folded = label.toLocaleLowerCase();
    if (selected.some((tag) => tag.name.toLocaleLowerCase() === folded)) {
      setNotice(`"${label}" is already on this story.`);
      setDraft("");
      return;
    }
    // Reuse over duplication: a label naming a curated tag is stored as a
    // reference to that row, so "Van life" and "van life" can't become two
    // different tags in the catalogue.
    const match = suggestions.find(
      (tag) => tag.name.toLocaleLowerCase() === folded,
    );
    setNotice(null);
    setDraft("");
    onChange([
      ...selected,
      match ? { id: match.id, name: match.name } : { id: null, name: label },
    ]);
  }

  function removeTag(index: number) {
    setNotice(null);
    onChange(selected.filter((_, i) => i !== index));
  }

  const unusedSuggestions = suggestions.filter(
    (tag) =>
      !selected.some(
        (chosen) =>
          chosen.name.toLocaleLowerCase() === tag.name.toLocaleLowerCase(),
      ),
  );

  // min-w-0: a <fieldset> defaults to min-width: min-content, so the
  // sideways-scrolling suggestion row would otherwise widen it off-screen.
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium">
        Tags
        {/* Same required-field marker as story-edit-form.tsx's Title/Story/
            Locations -- kept local rather than shared, since it's three
            lines and this component has no other dependency on that file.
            Enforced on the preview page's submit gate, not here. */}
        <span className="text-destructive">
          <span aria-hidden="true"> *</span>
          <span className="sr-only">{tCommon("requiredSuffix")}</span>
        </span>
      </legend>
      <p className="mt-1 text-xs text-muted-foreground">
        {t("hint", { max: MAX_TAGS_PER_REVISION })}
      </p>

      {selected.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {selected.map((tag, index) => (
            <li key={`${tag.id ?? "custom"}-${tag.name}`} className="nf-reveal">
              <span className="inline-flex h-9 items-center gap-1 rounded-full bg-tag-background pr-1 pl-3.5 text-sm font-medium text-tag-foreground">
                {tag.name}
                <button
                  type="button"
                  onClick={() => removeTag(index)}
                  aria-label={`Remove tag ${tag.name}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-surface-muted"
                >
                  <CloseIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-2.5 flex items-center gap-2">
        <label htmlFor={inputId} className="sr-only">
          {t("add")}
        </label>
        <input
          id={inputId}
          type="text"
          // No list=, and autoComplete/autoCorrect off: typing in this box
          // must never pop anything open over what is being typed.
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={draft}
          disabled={atCap}
          maxLength={TAG_MAX_LENGTH}
          placeholder={atCap ? t("limitReached") : t("placeholder")}
          aria-describedby={notice ? noticeId : undefined}
          onChange={(e) => {
            const value = e.target.value;
            // Comma is a separator, not a character in a tag label.
            if (value.endsWith(",")) {
              addTag(value.slice(0, -1));
              return;
            }
            setDraft(value);
            if (notice) setNotice(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Stopping the default keeps Enter from ever submitting
              // anything around this control.
              e.preventDefault();
              addTag(draft);
            } else if (e.key === "Backspace" && draft === "") {
              if (selected.length > 0) removeTag(selected.length - 1);
            }
          }}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border-subtle px-3 text-sm disabled:opacity-60 dark:bg-transparent"
        />
        <button
          type="button"
          onClick={() => addTag(draft)}
          disabled={atCap || draft.trim() === ""}
          className="press h-11 shrink-0 rounded-xl border border-border-subtle px-4 text-sm font-semibold hover:bg-surface-muted disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {/* Suggestions as one sideways-scrolling row of tap-to-add chips,
          the same pattern as the Expenses step's "+ Category" chips
          (2026-12-01). It replaces a "Choose tags" dropdown: chips show what
          is on offer without a tap, and adding one is a single tap. Never
          opens over what is being typed. */}
      {!atCap && unusedSuggestions.length > 0 && (
        <div
          role="group"
          aria-label={t("suggested")}
          className="nf-scroll-x -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] sm:-mx-6 sm:px-6"
        >
          {unusedSuggestions.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => addTag(tag.name)}
              className="press inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-border-subtle pr-3.5 pl-2.5 text-[13px] font-semibold whitespace-nowrap text-foreground/85 transition-colors hover:border-accent/50 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <PlusIcon aria-hidden className="h-3.5 w-3.5 text-accent" />
              {tag.name}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <p
          id={noticeId}
          role="status"
          className="mt-1 text-xs text-muted-foreground"
        >
          {notice}
        </p>
      )}
    </fieldset>
  );
}
