"use client";

import { createContext, useContext } from "react";
import { useTranslations } from "next-intl";
import { Sparkline } from "@/components/plans/sparkline";
import { StoryLimitNotice } from "@/components/plans/story-limit-notice";
import { STORY_STATS_DAYS } from "@/lib/plans/constants";
import type { StoryLimitState } from "@/lib/plans/limits";

/** One story's view numbers, ready to render (built server-side in page.tsx). */
export type StoryViewStats = {
  total: number;
  recent: number;
  /** One entry per day, oldest first, ending today. */
  series: number[];
};

/** Per-story stats by story id. Empty for a free viewer. */
const StoryStatsContext = createContext<Record<string, StoryViewStats>>({});

export const StoryStatsProvider = StoryStatsContext.Provider;

/**
 * "12 views · 3 in the last 30 days" plus a sparkline, on a story card. Pro
 * only: for anyone else the context is empty and this renders nothing, and
 * get_my_story_stats() would refuse them anyway (WHV22).
 */
export function StoryViews({ storyId }: { storyId: string }) {
  const t = useTranslations("plans.stats");
  const stats = useContext(StoryStatsContext)[storyId];
  if (!stats) return null;

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/65">
      <span className="tabular-nums">
        {t("storyViews", {
          total: stats.total,
          recent: stats.recent,
          days: STORY_STATS_DAYS,
        })}
      </span>
      <Sparkline
        values={stats.series}
        label={t("sparklineLabel", {
          days: STORY_STATS_DAYS,
          total: stats.recent,
        })}
      />
    </div>
  );
}

/**
 * The strip under the page title: the story-limit counter (free, near the
 * limit), everyone's all-time total views, and a one-line note that
 * per-story stats are a Pro feature (free only).
 */
export function MyStoriesPlanSummary({
  limitState,
  viewTotal,
  isPro,
}: {
  limitState: StoryLimitState;
  viewTotal: number | null;
  isPro: boolean;
}) {
  const t = useTranslations("plans.stats");
  const showLimit = limitState.kind === "near" || limitState.kind === "reached";
  if (!showLimit && viewTotal === null) return null;

  return (
    <section
      aria-label={t("totalViews")}
      className="mt-3 space-y-2 rounded-md border border-border-subtle px-4 py-3 text-sm"
    >
      {viewTotal !== null && (
        <p>
          <span className="text-muted-foreground">{t("totalViews")}: </span>
          <span className="font-semibold tabular-nums">
            {t("totalViewsValue", { count: viewTotal })}
          </span>
        </p>
      )}
      {viewTotal !== null && !isPro && (
        <p className="text-xs text-muted-foreground">{t("proNote")}</p>
      )}
      {showLimit && <StoryLimitNotice state={limitState} />}
    </section>
  );
}
