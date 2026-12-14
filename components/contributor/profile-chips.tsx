import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";

/**
 * A capped, wrapping row of fact chips on a contributor's profile (the
 * places they worked in, the topics they wrote about).
 *
 * The first `shown` chips always show. Past that, the rest wait behind a
 * "+N" pill -- a native <details>, so it works without JavaScript, is
 * keyboard-operable and announces its expanded state -- and appear in place,
 * in the same row, when it is opened; the pill then reads "Less". The same
 * shape as the story page's tag row (DESIGN.md, Story Page > Tags), so a
 * contributor with forty stories shows six topic chips, not a wall.
 *
 * Hiding one chip behind a "+1" saves nothing, so a list that is only one
 * over the cap shows in full.
 */
export function ProfileChips({
  label,
  values,
  shown,
  tone = "tag",
  moreLabel,
}: {
  /** The row's visible name ("Worked in", "Wrote about"). */
  label: string;
  /** Already ordered, most relevant first. */
  values: readonly string[];
  shown: number;
  tone?: "tag" | "place";
  /** Screen-reader name for the "+N" pill, e.g. "Show 4 more topics". */
  moreLabel: (count: number) => string;
}) {
  const t = useTranslations("contributors");
  if (values.length === 0) return null;
  const collapses = values.length > shown + 1;
  const hiddenCount = values.length - shown;
  const chipClass =
    tone === "place"
      ? "bg-surface text-foreground/80 ring-1 ring-border-subtle"
      : "bg-tag-background text-tag-foreground";

  return (
    <div className="flex flex-col gap-2">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="m-0">
        <ul className="group/chips m-0 flex list-none flex-wrap gap-1.5 p-0">
          {values.map((value, i) => {
            const folded = collapses && i >= shown;
            return (
              <li
                key={value}
                // --i staggers the reveal of the folded chips by their place
                // after the cap (profile-chip-in, app/globals.css).
                style={
                  folded ? ({ "--i": i - shown } as CSSProperties) : undefined
                }
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${chipClass} ${
                  folded
                    ? "profile-chip-in hidden group-has-[details[open]]/chips:block"
                    : ""
                }`}
              >
                {value}
              </li>
            );
          })}
          {collapses ? (
            <li className="order-last">
              <details>
                {/* after:-inset-2.5 widens the tap area to 44px without
                    making the pill itself bigger than the chips. */}
                <summary className="press relative cursor-pointer list-none rounded-full border border-border-subtle px-2.5 py-1 text-xs font-bold text-muted-foreground after:absolute after:-inset-2.5 after:content-[''] hover:text-foreground [&::-webkit-details-marker]:hidden">
                  <span className="group-has-[details[open]]/chips:hidden">
                    <span aria-hidden="true">
                      {t("moreChips", { count: hiddenCount })}
                    </span>
                    <span className="sr-only">{moreLabel(hiddenCount)}</span>
                  </span>
                  <span className="hidden group-has-[details[open]]/chips:inline">
                    <span aria-hidden="true">{t("fewerChips")}</span>
                    <span className="sr-only">{t("fewerChipsLabel")}</span>
                  </span>
                </summary>
              </details>
            </li>
          ) : null}
        </ul>
      </dd>
    </div>
  );
}
