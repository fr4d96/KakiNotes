"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import type { ActiveExpenseCategory } from "@/lib/story/active-lookups";
import { EXPENSE_NOTE_MAX_LENGTH } from "@/lib/validation/story";
import { DEFAULT_CURRENCY } from "@/lib/story/currency";
import { CloseIcon, PlusIcon } from "@/components/icons";

/**
 * One row of the optional expense breakdown, as the FORM holds it: amounts
 * are the raw strings the contributor is typing, not numbers. Parsing to
 * cents happens through expenseRowsToPayload() below, using the same
 * `Math.round(Number(x) * 100)` the headline total uses, so the two numbers
 * on screen can never round differently.
 *
 * A row is EITHER a curated category (categoryId set) OR one the contributor
 * named themselves (categoryId null) -- the same either/or shape
 * story_revision_tags has used since 20260812110000, and the database
 * enforces it with a CHECK.
 *
 * `name` travels with the row rather than being looked up from `categories`
 * each render, because a curated category can be retired (`active = false`)
 * while stories still reference it: it would be missing from the options
 * list and the row would render nameless.
 */
export type ExpenseDraftRow = {
  /** Null for a row whose category the contributor typed themselves. */
  categoryId: string | null;
  /** The curated category's name, or the typed one. Always displayable. */
  name: string;
  slug: string | null;
  amountDollars: string;
  note: string;
};

/**
 * Five rows, hard cap.
 *
 * A breakdown is a summary, not a ledger -- past a handful of lines it stops
 * being scannable, and the donut beside it caps at six slices for the same
 * reason. Capping also bounds how much contributor-typed vocabulary can
 * accumulate now that categories are no longer a closed set.
 *
 * set_revision_expenses() re-applies this server-side, truncating rather
 * than raising (an autosave should not start erroring because a client sent
 * one row too many) -- so this constant is the courtesy, not the boundary.
 */
export const MAX_EXPENSE_ROWS = 5;

/** How long a contributor-typed category name may be. Matches the CHECK. */
export const EXPENSE_LABEL_MAX_LENGTH = 60;

/**
 * The curated category whose row gets a free-text note in place of a fixed
 * description. Contributor-typed rows get one too -- see the row markup.
 */
const NOTE_CATEGORY_SLUG = "other";

/** A row the contributor named themselves. */
function isCustomRow(row: ExpenseDraftRow): boolean {
  return row.categoryId === null;
}

/**
 * Draft rows -> the payload set_revision_expenses() takes. The ONLY place
 * the form converts an expense row for saving.
 *
 * Every rule here is re-applied independently by the RPC (Engineering Rules
 * 2/3 -- this is the courtesy, that is the boundary):
 *
 *  - An EMPTY amount drops the row. `Number("")` is 0, not NaN, so without
 *    this an untouched row would be stored as a confident "$0.00". "I
 *    didn't record it" and "it cost nothing" are different claims, and a
 *    fake zero corrupts every future average across stories.
 *  - A part-typed or nonsense amount ("-", "1e", "abc") drops the row rather
 *    than saving garbage; the next keystroke that makes it a number brings
 *    it straight back.
 *  - A negative is clamped to 0, so a stray minus sign cannot make an
 *    autosave start erroring mid-typing.
 *  - A custom row with no label yet is dropped: it has nothing to store, and
 *    the database CHECK would reject (null, null) anyway.
 *  - At most MAX_EXPENSE_ROWS rows.
 */
export function expenseRowsToPayload(rows: ExpenseDraftRow[]): Array<{
  categoryId: string | null;
  customLabel: string | null;
  amountNzdCents: number;
  note: string | null;
}> {
  const payload: Array<{
    categoryId: string | null;
    customLabel: string | null;
    amountNzdCents: number;
    note: string | null;
  }> = [];
  for (const row of rows) {
    if (payload.length >= MAX_EXPENSE_ROWS) break;
    if (row.amountDollars.trim() === "") continue;
    const cents = Math.round(Number(row.amountDollars) * 100);
    if (!Number.isFinite(cents)) continue;

    const label = row.name.trim();
    if (isCustomRow(row) && label === "") continue;

    const note = row.note.trim();
    payload.push({
      categoryId: row.categoryId,
      customLabel: isCustomRow(row)
        ? label.slice(0, EXPENSE_LABEL_MAX_LENGTH)
        : null,
      amountNzdCents: Math.max(0, cents),
      note: note === "" ? null : note.slice(0, EXPENSE_NOTE_MAX_LENGTH),
    });
  }
  return payload;
}

/**
 * The breakdown's sum, as a DOLLAR STRING ready to drop straight into the
 * headline "Total expenses (NZD)" input.
 *
 * Goes through expenseRowsToPayload() rather than summing the raw strings,
 * so the auto-filled total counts exactly the rows that will actually be
 * saved -- a half-typed amount, or a custom row with no name yet,
 * contributes nothing here for the same reason it stores nothing there.
 *
 * Returns "" for an empty breakdown, which is the input's own empty value:
 * clearing the last row clears the total rather than parking a $0 on the
 * story.
 */
export function breakdownTotalDollars(rows: ExpenseDraftRow[]): string {
  const payload = expenseRowsToPayload(rows);
  if (payload.length === 0) return "";
  const cents = payload.reduce((sum, row) => sum + row.amountNzdCents, 0);
  // Cents -> dollars without a trailing ".00", since the input is a number
  // field the contributor may keep typing in.
  return String(cents / 100);
}

/**
 * Optional expense breakdown, sitting under the headline "Total expenses
 * (NZD)" input. That input stays the number the story is filed under; this
 * answers the follow-up question ("on what?").
 *
 * Categories are SUGGESTIONS, not a ceiling: a contributor can pick a
 * curated one or type their own. The curated list still earns its keep --
 * everyone who picks "Flights" aggregates together, and only the typed tail
 * is unmergeable across stories.
 *
 * Every row reads the same way whichever kind it is: a title, then a
 * sub-title under it. For a curated row those are the category's name and
 * its fixed description; for a typed one they are both the contributor's own
 * words. Same shape, so the list does not visibly sort itself into
 * first-class and second-class rows.
 *
 * At most MAX_EXPENSE_ROWS rows, and NOT scrollable -- five rows fit, so
 * there is nothing to scroll and no clipped content to hunt for.
 */
export function ExpenseBreakdown({
  categories,
  rows,
  totalExpenseDollars,
  currency = DEFAULT_CURRENCY,
  onChange,
}: {
  categories: ActiveExpenseCategory[];
  rows: ExpenseDraftRow[];
  /** The headline total, as typed. Used only for the advisory line. */
  totalExpenseDollars: string;
  /** ISO 4217 code of the revision's amounts (the editor's `currency`). */
  currency?: string;
  onChange: (next: ExpenseDraftRow[]) => void;
}) {
  const t = useTranslations("editor.expenses");
  const panelId = useId();
  // The row whose name field should take focus after "+ Your own" adds it.
  // A ref, not state: it is consumed by the effect that runs once the new
  // row has rendered, and must not itself cause a render.
  const pendingFocus = useRef<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    pendingFocus.current = null;
    listRef.current
      ?.querySelector<HTMLInputElement>(`[id="${panelId}-label-${index}"]`)
      ?.focus();
  }, [rows.length, panelId]);

  const describedCategories = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const unusedCategories = categories.filter(
    (c) => !rows.some((r) => r.categoryId === c.id),
  );

  const atCap = rows.length >= MAX_EXPENSE_ROWS;

  function addCuratedRow(categoryId: string) {
    const category = describedCategories.get(categoryId);
    if (!category || atCap) return;
    onChange([
      ...rows,
      {
        categoryId: category.id,
        name: category.name,
        slug: category.slug,
        amountDollars: "",
        note: "",
      },
    ]);
  }

  // "+ Your own" adds a blank, named-by-you row and puts the cursor in its
  // name. A row left without a name is simply not saved
  // (expenseRowsToPayload), so a stray tap costs nothing.
  function addCustomRow() {
    if (atCap) return;
    onChange([
      ...rows,
      { categoryId: null, name: "", slug: null, amountDollars: "", note: "" },
    ]);
    pendingFocus.current = rows.length;
  }

  function updateRow(index: number, patch: Partial<ExpenseDraftRow>) {
    onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  /** A typed name that repeats another row's, ignoring case. The RPC
   * dedupes the same way, so the repeat would silently vanish on save. */
  function isDuplicateName(index: number): boolean {
    const name = rows[index].name.trim().toLowerCase();
    if (name === "") return false;
    return rows.some(
      (r, i) => i !== index && r.name.trim().toLowerCase() === name,
    );
  }

  // Only rows with a real amount count. Number("") is 0, not NaN, so an
  // untouched row would otherwise silently join the sum at zero.
  const subtotalCents = rows.reduce((sum, row) => {
    if (row.amountDollars.trim() === "") return sum;
    const value = Number(row.amountDollars);
    if (!Number.isFinite(value) || value < 0) return sum;
    return sum + Math.round(value * 100);
  }, 0);

  const totalCents =
    totalExpenseDollars.trim() === "" ||
    !Number.isFinite(Number(totalExpenseDollars))
      ? null
      : Math.round(Number(totalExpenseDollars) * 100);

  const exceedsTotal = totalCents !== null && subtotalCents > totalCents;

  const chip =
    "press inline-flex h-9 items-center gap-1 rounded-full border border-border-subtle pr-3.5 pl-2.5 text-[13px] font-semibold text-foreground/85 transition-colors hover:border-accent/50 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  // Tidied 2026-12-01 (owner: "too much information"): no fold-out panel,
  // no intro paragraph, no per-category descriptions, no select plus a
  // separate "name your own" field, no running subtotal (the total above
  // and the figure below already say it). What is left: the rows, and one
  // row of tappable "+ Category" chips to add more.
  return (
    <section aria-labelledby={`${panelId}-heading`} className="mt-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`${panelId}-heading`} className="text-sm font-semibold">
          {t("heading")}
        </h3>
        <span className="text-xs text-muted-foreground">
          {t("upTo", { max: MAX_EXPENSE_ROWS })}
        </span>
      </div>

      {rows.length > 0 && (
        <ul ref={listRef} className="mt-2 divide-y divide-border-subtle">
          {rows.map((row, index) => {
            const custom = isCustomRow(row);
            const wantsNote = custom || row.slug === NOTE_CATEGORY_SLUG;
            const duplicate = custom && isDuplicateName(index);
            return (
              <li
                key={row.categoryId ?? `custom-${index}`}
                className="nf-reveal flex items-start gap-2 py-2.5"
              >
                <div className="min-w-0 flex-1 pt-1.5">
                  {custom ? (
                    <>
                      <label
                        htmlFor={`${panelId}-label-${index}`}
                        className="sr-only"
                      >
                        {t("categoryName")}
                      </label>
                      <input
                        id={`${panelId}-label-${index}`}
                        type="text"
                        value={row.name}
                        maxLength={EXPENSE_LABEL_MAX_LENGTH}
                        placeholder={t("spentOn")}
                        aria-invalid={duplicate || undefined}
                        aria-describedby={
                          duplicate ? `${panelId}-dup-${index}` : undefined
                        }
                        onChange={(e) =>
                          updateRow(index, { name: e.target.value })
                        }
                        onKeyDown={(e) => {
                          // Enter must never submit the editor around it.
                          if (e.key === "Enter") e.preventDefault();
                        }}
                        className="block w-full border-b border-dashed border-border-subtle bg-transparent py-0.5 text-sm font-medium placeholder:font-normal placeholder:text-muted-foreground/70 focus:border-solid focus:border-accent focus:outline-none"
                      />
                      {duplicate && (
                        <p
                          id={`${panelId}-dup-${index}`}
                          className="mt-1 text-xs text-destructive"
                        >
                          {t("duplicate")}
                        </p>
                      )}
                    </>
                  ) : (
                    <label
                      htmlFor={`${panelId}-amount-${index}`}
                      className="block text-sm font-medium"
                    >
                      {row.name}
                    </label>
                  )}

                  {wantsNote && (
                    <>
                      <label
                        htmlFor={`${panelId}-note-${index}`}
                        className="sr-only"
                      >
                        {t("noteLabel")}
                      </label>
                      <input
                        id={`${panelId}-note-${index}`}
                        type="text"
                        value={row.note}
                        maxLength={EXPENSE_NOTE_MAX_LENGTH}
                        placeholder={t("notePlaceholder")}
                        onChange={(e) =>
                          updateRow(index, { note: e.target.value })
                        }
                        className="mt-1 w-full border-b border-dashed border-border-subtle bg-transparent py-0.5 text-xs text-muted-foreground placeholder:text-muted-foreground/70 focus:border-solid focus:border-accent focus:outline-none"
                      />
                    </>
                  )}
                </div>
                <input
                  id={`${panelId}-amount-${index}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={row.amountDollars}
                  placeholder={currency}
                  aria-label={
                    custom
                      ? `Amount for ${row.name.trim() || "this category"}`
                      : undefined
                  }
                  onChange={(e) =>
                    updateRow(index, { amountDollars: e.target.value })
                  }
                  className="w-28 rounded-xl border border-border-subtle px-3 py-2 text-right text-sm tabular-nums dark:bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  aria-label={`Remove ${row.name.trim() || "this category"} from the breakdown`}
                  className="press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                >
                  <CloseIcon className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {atCap ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {t("atCap", { max: MAX_EXPENSE_ROWS })}
        </p>
      ) : (
        // One sideways-scrolling row (owner request 2026-12-01), "Your own"
        // first. Scrollbar hidden and the right edge faded so the overflow
        // reads as "more this way"; the padding gives the focus ring room
        // that overflow-x-auto would otherwise clip.
        <div
          role="group"
          aria-label={t("addLabel")}
          className="nf-scroll-x -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] sm:-mx-6 sm:px-6"
        >
          <button
            type="button"
            onClick={addCustomRow}
            aria-label={`${t("addLabel")}: ${t("addYourOwn")}`}
            className={`${chip} shrink-0 border-dashed`}
          >
            <PlusIcon aria-hidden className="h-3.5 w-3.5 text-accent" />
            {t("addYourOwn")}
          </button>
          {unusedCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => addCuratedRow(category.id)}
              aria-label={`${t("addLabel")}: ${category.name}`}
              title={category.description ?? undefined}
              className={`${chip} shrink-0 whitespace-nowrap`}
            >
              <PlusIcon aria-hidden className="h-3.5 w-3.5 text-accent" />
              {category.name}
            </button>
          ))}
        </div>
      )}

      {exceedsTotal && (
        // Advisory, never blocking -- see this component's header.
        <p
          role="status"
          className="mt-3 text-xs text-amber-700 dark:text-amber-300"
        >
          {t("exceedsTotal")}
        </p>
      )}
    </section>
  );
}
