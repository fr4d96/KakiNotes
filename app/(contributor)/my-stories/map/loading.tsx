import { useTranslations } from "next-intl";
import { LoadingScreen, Skeleton } from "@/components/ui/skeleton";

/**
 * Trips' own fallback, shaped like the page it stands in for
 * (story-folders-view.tsx): the stat line and "New trip" pill, then trip
 * timelines -- a wide cover, title and dates, and a few stops down a line,
 * each with its dates, title and a small cover on the right.
 *
 * Every bar is a relative width inside a min-w-0 column, so nothing can push
 * a card past the edge of a phone screen.
 */
export default function StoryFoldersLoading() {
  const t = useTranslations("common.loadingLabels");
  return (
    <LoadingScreen
      label={t("folders")}
      className="mx-auto max-w-3xl px-4 pt-4 pb-12 sm:px-6 sm:py-16"
    >
      <div className="mt-3 flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>

      <Skeleton className="mt-6 h-6 w-28" />
      <div className="mt-4 flex flex-col gap-6">
        {Array.from({ length: 2 }, (_, i) => (
          <div
            key={i}
            className="nf-skeleton-group overflow-hidden rounded-3xl border border-border-subtle bg-surface"
          >
            <Skeleton className="aspect-[2/1] w-full rounded-none" />
            <div className="flex flex-col gap-2 px-4 pt-3">
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
            <div className="flex flex-col gap-4 px-4 py-4">
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className="flex items-start gap-3">
                  <Skeleton className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                  <Skeleton className="aspect-[4/3] w-20 shrink-0 rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </LoadingScreen>
  );
}
