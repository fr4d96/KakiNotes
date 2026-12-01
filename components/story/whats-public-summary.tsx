import { useTranslations } from "next-intl";
import { ChevronIcon, EyeIcon } from "@/components/icons";

// Labels live in messages/<locale>.json at `whatsPublic.attribution`, keyed
// by the contributor_attribution_type enum value itself.

export type WhatsPublicSummaryProps = {
  attributionType: string;
  attributionValue: string;
  hasExcerpt: boolean;
  imageCount: number;
  /** Count of `imageCount` that carry a visible caption. */
  captionedImageCount: number;
};

/**
 * Prompt 7: "Show exactly which fields are public" -- a plain-language
 * summary of what a reader will actually see if this story is approved,
 * shown alongside the contributor's own approve/submit action. Never
 * includes internal editorial or moderation notes (editor_note,
 * moderation_action_notes, story_publication_consent_notes) -- those are
 * staff-only, structurally separate tables this component's caller never
 * even queries (see get_story_preview()), not merely hidden here.
 */
export function WhatsPublicSummary({
  attributionType,
  attributionValue,
  hasExcerpt,
  imageCount,
  captionedImageCount,
}: WhatsPublicSummaryProps) {
  const t = useTranslations("whatsPublic");
  const key = `attribution.${attributionType}` as never;
  // An enum value this app has not been taught renders as itself rather
  // than as a missing-message error.
  const attributionLabel = t.has(key) ? t(key) : attributionType;

  // Collapsed by default: a one-line button that opens the details on tap
  // (owner request 2026-12-01 -- the open list took too much room). A native
  // <details> needs no client code and is keyboard-operable and announced as
  // expandable; the content stays in the DOM, so nothing is hidden from
  // assistive tech that asks for it.
  return (
    <details className="group/public rounded-2xl border border-border-subtle text-sm">
      <summary className="press press-hover-only flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <EyeIcon aria-hidden className="h-4 w-4 shrink-0 text-accent" />
        <h2 className="min-w-0 flex-1 text-sm font-semibold">{t("heading")}</h2>
        <ChevronIcon
          aria-hidden
          className="h-4 w-4 shrink-0 rotate-90 text-muted-foreground transition-transform duration-200 group-open/public:-rotate-90 motion-reduce:transition-none"
        />
      </summary>
      <div className="nf-reveal px-4 pb-4">
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>
            {t.rich("nameLine", {
              value: attributionValue,
              attribution: attributionLabel,
              name: (chunks) => <strong>{chunks}</strong>,
            })}
          </li>
          <li>{hasExcerpt ? t("titleExcerptAndBody") : t("titleAndBody")}</li>
          <li>{t("tripDetails")}</li>
          {imageCount > 0 && (
            <li>
              {captionedImageCount > 0
                ? t("imagesWithCaptions", {
                    count: imageCount,
                    captioned: captionedImageCount,
                  })
                : t("images", { count: imageCount })}
            </li>
          )}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          {t("notesNeverShown")}{" "}
          <a href="/copyright" className="underline underline-offset-2">
            {t("copyrightRemoval")}
          </a>
          .
        </p>
      </div>
    </details>
  );
}
