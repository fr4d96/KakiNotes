"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/i18n/locales";
import { FREE_IMAGES_PER_STORY, FREE_STORY_LIMIT } from "@/lib/plans/constants";
import type { MyPlan } from "@/lib/plans/schema";

/**
 * Settings -> Your plan. Read-only: Pro is granted by an admin and cannot
 * be bought yet, so there is nothing to press. Only drawn for a signed-in
 * viewer (the page passes null otherwise). What this shows is a display of
 * get_my_plan(); the limits themselves are enforced in the database.
 */
export function PlanSetting({
  plan,
  locale,
}: {
  plan: MyPlan | null;
  locale: Locale;
}) {
  const t = useTranslations("plans.settings");
  const headingId = useId();
  if (!plan) return null;

  const isPro = plan.plan === "pro";
  const planName = isPro ? t("proLabel") : t("freeLabel");
  const until =
    isPro && plan.proUntil ? formatDate(plan.proUntil, locale) : null;

  return (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="px-1 text-sm font-bold text-muted-foreground"
      >
        {t("title")}
      </h2>
      <div className="mt-2 rounded-2xl bg-surface p-4 shadow-sm sm:p-5">
        <p className="text-base font-bold">
          {planName}
          {until && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {t("proUntil", { date: until })}
            </span>
          )}
        </p>
        {isPro ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t("proIncludes")}
          </p>
        ) : plan.isStaff ? (
          <p className="mt-1 text-sm text-muted-foreground">{t("staff")}</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("freeLimits", {
                stories: plan.storyLimit ?? FREE_STORY_LIMIT,
                images: plan.imagesPerStoryLimit ?? FREE_IMAGES_PER_STORY,
              })}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {plan.storiesOwned !== null && (
                <>
                  {t("usage", {
                    owned: plan.storiesOwned,
                    limit: plan.storyLimit ?? FREE_STORY_LIMIT,
                  })}{" "}
                </>
              )}
              {t("notForSale")}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
