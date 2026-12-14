"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BUTTON_DANGER,
  BUTTON_OUTLINE,
  BUTTON_PRIMARY,
  EMPTY_STATE,
  FIELD,
  FIELD_LABEL,
  PANEL,
} from "@/app/(moderation)/moderation/ui";
import type { AwaitingReviewRow } from "@/lib/story/moderation";
import { markReviewedAction, takeDownAction } from "./actions";

/** "today" / "1 day" / "3 days" live without review. */
function liveFor(publishedAt: string): string {
  const days = Math.max(
    0,
    Math.floor((Date.now() - new Date(publishedAt).getTime()) / 86_400_000),
  );
  return days === 0
    ? "live since today"
    : `live ${days} day${days === 1 ? "" : "s"}`;
}

/**
 * The post-publication review queue (publish-on-submit, 2026-12-14).
 * Keeping a story needs no note. Taking one down does, because it goes back
 * to its contributor with that reason as the only explanation they get;
 * take_down_published_story() enforces the same rule server-side.
 */
export function PublishedQueue({ rows }: { rows: AwaitingReviewRow[] }) {
  if (rows.length === 0) {
    return (
      <p className={EMPTY_STATE}>
        You&apos;re all caught up. New stories and edits land here as soon as
        they go live.
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <PublishedRow key={row.revision_id} row={row} />
      ))}
    </ul>
  );
}

function PublishedRow({ row }: { row: AwaitingReviewRow }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [takingDown, setTakingDown] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reasonId = `reason-${row.revision_id}`;
  const errorId = `error-${row.revision_id}`;

  async function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setPending(true);
    setError(null);
    const result = await action();
    if (result.ok) {
      router.refresh();
      return;
    }
    setPending(false);
    setError(result.error ?? "Something went wrong.");
  }

  function keep() {
    void run(() => markReviewedAction(row.revision_id));
  }

  function takeDown() {
    if (reason.trim() === "") {
      setError("Say why it's coming down — the contributor sees this.");
      return;
    }
    void run(() =>
      takeDownAction({
        storyId: row.story_id,
        expectedVersion: row.story_version,
        slug: row.slug,
        reason: reason.trim(),
      }),
    );
  }

  return (
    <li className={PANEL}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">
          {/* New tab: the moderator reads the live page, and keeps this queue. */}
          <Link
            href={`/stories/${row.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:no-underline"
          >
            {row.title}
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
        </h2>
        <p className="text-sm text-muted-foreground">
          {row.contributor_name ?? "A contributor"} ·{" "}
          {row.is_update ? "edited, " : "new, "}
          {liveFor(row.published_at)}
        </p>
      </div>

      {takingDown && (
        <div className="mt-3">
          <label htmlFor={reasonId} className={`block ${FIELD_LABEL}`}>
            Why is it coming down?
            <span className="ml-2 font-normal text-muted-foreground">
              The contributor sees this
            </span>
          </label>
          <textarea
            id={reasonId}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            rows={3}
            maxLength={2000}
            aria-invalid={error !== null && reason.trim() === ""}
            aria-describedby={error ? errorId : undefined}
            className={FIELD}
          />
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {takingDown ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={takeDown}
              className={BUTTON_DANGER}
            >
              {pending ? "Taking down…" : "Take it down"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setTakingDown(false);
                setError(null);
              }}
              className={BUTTON_OUTLINE}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={keep}
              className={BUTTON_PRIMARY}
            >
              {pending ? "Saving…" : "Looks fine — keep it"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setTakingDown(true)}
              className={BUTTON_OUTLINE}
            >
              Take down…
            </button>
          </>
        )}
      </div>
    </li>
  );
}
