import { useTranslations } from "next-intl";
import { Skeleton, LoadingScreen } from "@/components/ui/skeleton";
import { StoryCardGridSkeleton } from "@/components/story/story-card-skeleton";

/**
 * One contributor's public profile (../../_shared/contributor-profile.tsx):
 * the cover banner with the avatar over its lower edge, name, a bio line,
 * the three-cell glance strip, then the stories. Same columns and offsets as
 * the page, so nothing jumps when it arrives.
 */
export default function ContributorProfileLoading() {
  const t = useTranslations("common.loadingLabels");
  return (
    <LoadingScreen
      label={t("contributorProfile")}
      className="mx-auto max-w-7xl px-4 pt-4 pb-12 sm:px-6 sm:pt-8 sm:pb-16"
    >
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-36 w-full rounded-3xl sm:h-56" />
        <div className="relative -mt-12 px-3 sm:-mt-14 sm:px-5">
          <Skeleton className="h-24 w-24 rounded-full ring-4 ring-background sm:h-28 sm:w-28" />
        </div>
        <div className="mt-3 flex flex-col gap-2 px-1 sm:px-2">
          <Skeleton className="h-8 w-52 sm:h-10" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-4 w-full max-w-[65ch]" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-4 h-14 w-full max-w-md" />
        </div>
      </div>

      <div className="mt-10 sm:mt-14">
        <Skeleton className="h-7 w-48" />
        <div className="mt-5">
          <StoryCardGridSkeleton count={4} />
        </div>
      </div>
    </LoadingScreen>
  );
}
