"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronIcon } from "@/components/icons";
import { saveContributorNoteAction } from "@/app/(contributor)/stories/[id]/edit/actions";

const SAVE_DEBOUNCE_MS = 800;

/**
 * The private note to editors, on the Review page (moved from the Places
 * step, owner request 2026-12-01): it is something you say about the story
 * as a whole, right before sending it, so it sits beside the send button.
 *
 * Collapsed unless a note already exists. Autosaves a moment after typing
 * stops (and on blur), through saveContributorNoteAction, which re-reads
 * the rest of the draft on the server. Each save bumps the draft's version,
 * so the page is refreshed afterwards: the submit panel's expectedVersion
 * then matches, and sending never fails as "changed elsewhere".
 */
export function ContributorNoteField({
  storyId,
  initialNote,
}: {
  storyId: string;
  initialNote: string;
}) {
  const t = useTranslations("editor.fields");
  const router = useRouter();
  const [note, setNote] = useState(initialNote);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const lastSaved = useRef(initialNote);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaId = useId();

  async function save(value: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    if (value === lastSaved.current) return;
    setState("saving");
    const result = await saveContributorNoteAction(storyId, value);
    if (result.ok) {
      lastSaved.current = value;
      setError(null);
      setState("saved");
      startTransition(() => router.refresh());
    } else {
      setError(result.error);
      setState("error");
    }
  }

  // Leaving the page mid-debounce (e.g. tapping Submit right after typing)
  // still saves what was typed: the pending save fires now instead.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (pending.current !== null && pending.current !== lastSaved.current) {
        void saveContributorNoteAction(storyId, pending.current);
      }
    },
    [storyId],
  );

  return (
    <details
      open={initialNote.trim() !== "" || undefined}
      className="group/note rounded-2xl border border-border-subtle"
    >
      <summary className="press press-hover-only flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-2 text-sm font-medium select-none hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          {t("noteToEditors")}{" "}
          <span className="font-normal text-muted-foreground">
            {t("noteToEditorsHint")}
          </span>
        </span>
        <ChevronIcon
          aria-hidden
          className="h-4 w-4 shrink-0 rotate-90 text-muted-foreground transition-transform duration-200 group-open/note:-rotate-90 motion-reduce:transition-none"
        />
      </summary>
      <div className="px-4 pb-4">
        <label htmlFor={textareaId} className="sr-only">
          {t("noteToEditors")}
        </label>
        <textarea
          id={textareaId}
          value={note}
          maxLength={2000}
          rows={3}
          placeholder={t("noteToEditorsPlaceholder")}
          onChange={(e) => {
            const value = e.target.value;
            setNote(value);
            setState("idle");
            if (timer.current) clearTimeout(timer.current);
            pending.current = value;
            timer.current = setTimeout(
              () => void save(value),
              SAVE_DEBOUNCE_MS,
            );
          }}
          onBlur={() => void save(note)}
          className="w-full rounded-xl border border-border-subtle px-3 py-2 text-sm dark:bg-transparent"
        />
        <p
          role="status"
          className={`mt-1 min-h-4 text-xs ${state === "error" ? "text-destructive" : "text-muted-foreground"}`}
        >
          {state === "saving"
            ? t("noteSaving")
            : state === "saved"
              ? t("noteSaved")
              : state === "error"
                ? error
                : null}
        </p>
      </div>
    </details>
  );
}
