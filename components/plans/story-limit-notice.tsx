import { useTranslations } from "next-intl";
import type { StoryLimitState } from "@/lib/plans/limits";

/**
 * The "X of 20 stories" counter and, at the limit, the plain-language
 * explanation. Nothing for Pro/staff (unlimited) or for a free user well
 * under the limit. Messaging only: create_self_service_draft raises WHV20
 * whatever this shows.
 *
 * The upgrade wording is deliberately neutral: Pro is granted by an admin
 * and cannot be bought yet, so there is no button.
 */
export function StoryLimitNotice({ state }: { state: StoryLimitState }) {
  const t = useTranslations("plans");

  if (state.kind === "reached") {
    return (
      <div
        role="status"
        className="rounded-md border border-border-subtle bg-surface-muted px-4 py-3 text-sm"
      >
        <p className="font-semibold">
          {t("storyLimitReachedTitle", { limit: state.limit })}
        </p>
        <p className="mt-0.5 text-muted-foreground">
          {t("storiesCounter", { owned: state.owned, limit: state.limit })}
          {". "}
          {t("storyLimitReachedBody")}
        </p>
      </div>
    );
  }

  if (state.kind === "near") {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">
          {t("storiesCounter", { owned: state.owned, limit: state.limit })}
        </span>
        {". "}
        {t("storyLimitNear")}
      </p>
    );
  }

  return null;
}
