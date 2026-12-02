import { useTranslations } from "next-intl";
import { LoadingScreen, Skeleton } from "@/components/ui/skeleton";

/**
 * Trips' own fallback, shaped like the page it stands in for
 * (story-folders-view.tsx): the intro line, the stat pills, the "New trip"
 * pill, then trip cards -- cover, title, count, action pills. Without it the
 * tab borrowed the contributor area's My Stories skeleton, whose thumbnail
 * rows looked nothing like this page and jumped on arrival.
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
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3.5 w-full max-w-md" />
        <Skeleton className="h-3.5 w-3/5 max-w-xs" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-7 w-16 rounded-full" />
        <Skeleton className="h-7 w-28 rounded-full" />
      </div>
      <Skeleton className="mt-5 h-12 w-36 rounded-full" />

      <Skeleton className="mt-10 h-6 w-28" />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div
            key={i}
            className="nf-skeleton-group overflow-hidden rounded-2xl border border-border-subtle bg-surface"
          >
            <Skeleton className="aspect-[16/9] w-full rounded-none" />
            <div className="flex flex-col gap-2 px-4 pt-3">
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="flex gap-2 p-3">
              <Skeleton className="h-11 w-24 rounded-full" />
              <Skeleton className="h-11 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </LoadingScreen>
  );
}
