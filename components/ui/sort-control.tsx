"use client";

import { useState } from "react";
import { SortIcon } from "@/components/icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useIsPhone } from "@/components/ui/use-is-phone";

/**
 * The sort control from My Stories, as a reusable piece: from `sm` up a
 * "sort by" select plus an order toggle; on a phone one icon button that opens
 * a bottom sheet of radio groups (Done / Reset in its foot). It owns no sort
 * logic -- the caller supplies the options, the current value and the already
 * translated strings, and applies changes.
 */
export type SortControlValue<K extends string> = {
  key: K;
  direction: "asc" | "desc";
};

export type SortControlLabels = {
  button: string;
  buttonActive: string;
  title: string;
  keyLabel: string;
  directionLabel: string;
  toggleDirection: string;
  announce: string;
  done: string;
  reset: string;
};

const TOOL_CLASS =
  "press relative inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full text-foreground/75 transition-colors after:absolute after:-inset-0.5 after:content-[''] hover:bg-surface-muted hover:text-foreground active:bg-surface-muted md:border md:border-border-subtle md:px-3.5 md:text-sm md:font-medium";

function RadioGroup<V extends string>({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (value: V) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 font-mono text-xs font-bold tracking-wide text-foreground/60 uppercase">
        {legend}
      </legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 text-sm font-medium has-[:checked]:bg-surface-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
        >
          <input
            type="radio"
            name={name}
            // Never part of a surrounding <form> (the Stories filter form):
            // the sort is applied by its own handler, not submitted.
            form={`${name}-detached`}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="h-4 w-4 accent-accent"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function SortControl<K extends string>({
  idPrefix,
  keys,
  directionLabels,
  naturalDirection,
  value,
  isDefault,
  labels,
  onChange,
  onReset,
  pending = false,
}: {
  idPrefix: string;
  keys: { value: K; label: string }[];
  /** Per key, what "asc" / "desc" means to a reader ("A–Z", "Newest first"). */
  directionLabels: Record<K, { asc: string; desc: string }>;
  /** The direction a key starts in when picked. */
  naturalDirection: Record<K, "asc" | "desc">;
  value: SortControlValue<K>;
  isDefault: boolean;
  labels: SortControlLabels;
  onChange: (next: SortControlValue<K>) => void;
  onReset: () => void;
  pending?: boolean;
}) {
  const isPhone = useIsPhone();
  const [open, setOpen] = useState(false);
  const pick = (key: K) => onChange({ key, direction: naturalDirection[key] });

  return (
    <div className="flex items-center gap-1" aria-busy={pending || undefined}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={labels.buttonActive}
        title={labels.button}
        className={`${TOOL_CLASS} sm:hidden ${isDefault ? "" : "text-accent"}`}
      >
        <SortIcon className="h-5 w-5" />
      </button>
      <div className="flex items-center gap-1 max-sm:hidden">
        <label
          className={`${TOOL_CLASS} cursor-pointer`}
          title={labels.keyLabel}
        >
          <SortIcon className="h-5 w-5" />
          <span className="sr-only">{labels.keyLabel}</span>
          <select
            value={value.key}
            onChange={(event) => pick(event.target.value as K)}
            className="cursor-pointer bg-transparent text-sm font-medium focus:outline-none"
          >
            {keys.map((key) => (
              <option key={key.value} value={key.value}>
                {key.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              direction: value.direction === "asc" ? "desc" : "asc",
            })
          }
          aria-label={labels.toggleDirection}
          className={TOOL_CLASS}
        >
          {directionLabels[value.key][value.direction]}
        </button>
      </div>
      <span role="status" className="sr-only">
        {isDefault ? "" : labels.announce}
      </span>
      {isPhone && (
        <BottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title={labels.title}
          footer={
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-5 text-sm font-black text-accent-foreground"
              >
                {labels.done}
              </button>
              {!isDefault && (
                <button
                  type="button"
                  onClick={onReset}
                  className="press inline-flex min-h-12 items-center justify-center rounded-full border border-border-subtle px-5 text-sm font-bold"
                >
                  {labels.reset}
                </button>
              )}
            </div>
          }
        >
          <div className="flex flex-col gap-5">
            <RadioGroup
              name={`${idPrefix}-sort-key`}
              legend={labels.keyLabel}
              value={value.key}
              options={keys}
              onChange={pick}
            />
            <RadioGroup
              name={`${idPrefix}-sort-direction`}
              legend={labels.directionLabel}
              value={value.direction}
              options={(["asc", "desc"] as const).map((direction) => ({
                value: direction,
                label: directionLabels[value.key][direction],
              }))}
              onChange={(direction) => onChange({ ...value, direction })}
            />
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
