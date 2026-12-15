"use client";

import { ChevronIcon } from "@/components/icons";
import { isCountrySlug, type CountrySlug } from "@/lib/story/countries";

export type CountrySelectOption = {
  value: CountrySlug;
  flag: string;
  name: string;
  /** Shown in the option text only (` · 5`), never on the visible label. */
  count?: number;
};

/**
 * A small country picker: a visible label (flag + name + chevron) with an
 * invisible native <select> laid over it, so the OS picker opens on tap.
 * The select is text-base (16px) so iOS doesn't zoom on focus. The label
 * is filled only while it narrows a list -- a country chosen where an "all"
 * choice exists (My Stories, Trips). Without one (the Stories tab, where a
 * country is always chosen) it stays plain, so it never reads as a filter.
 */
export function CountrySelect({
  id,
  label,
  value,
  options,
  allOption = null,
  onChange,
}: {
  id: string;
  /** Screen-reader label for the select. */
  label: string;
  value: CountrySlug | "all";
  options: CountrySelectOption[];
  /** Adds an "all" choice (🌏) first; null for none. */
  allOption?: { label: string; count?: number } | null;
  onChange: (value: CountrySlug | "all") => void;
}) {
  const isAll = value === "all";
  const filled = allOption !== null && !isAll;
  const selected = options.find((option) => option.value === value);
  return (
    <div
      className={`relative -mr-1 shrink-0 rounded-full has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-foreground ${
        filled
          ? "border border-transparent bg-foreground text-background"
          : "border border-border-subtle text-foreground/75 hover:bg-surface-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none inline-flex h-11 items-center gap-1.5 px-3 text-sm font-semibold whitespace-nowrap"
      >
        <span>{isAll ? "🌏" : selected?.flag}</span>
        {isAll ? allOption?.label : selected?.name}
        <ChevronIcon className="h-4 w-4 rotate-90 opacity-70" />
      </span>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        // Keeps the bottom tab bar on screen while focused: see
        // components/use-text-entry-focus.ts.
        data-keep-tab-bar=""
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "all" && allOption) onChange("all");
          else if (isCountrySlug(next)) onChange(next);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
      >
        {allOption ? (
          <option value="all">
            {allOption.count === undefined
              ? `🌏 ${allOption.label}`
              : `🌏 ${allOption.label} · ${allOption.count}`}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.count === undefined
              ? `${option.flag} ${option.name}`
              : `${option.flag} ${option.name} · ${option.count}`}
          </option>
        ))}
      </select>
    </div>
  );
}
