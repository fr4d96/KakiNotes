import type { Metadata } from "next";
import { listPublishedAwaitingReview } from "@/lib/story/moderation";
import { PAGE, PAGE_INTRO, PAGE_TITLE } from "@/app/(moderation)/moderation/ui";
import { PublishedQueue } from "./published-queue";

export const metadata: Metadata = {
  title: "Published — to review",
  robots: { index: false, follow: false },
};

// Staff content, always the caller's own current view.
export const dynamic = "force-dynamic";

export default async function PublishedReviewPage() {
  const rows = await listPublishedAwaitingReview();

  return (
    <div className={`${PAGE} space-y-4`}>
      <div>
        <h1 className={PAGE_TITLE}>Published — to review</h1>
        <p className={PAGE_INTRO}>
          Stories and edits go live as soon as their author publishes them. Read
          each one: keep it, or take it down and tell the contributor why — they
          can fix it and publish again. Oldest first, because that one has been
          live unchecked the longest.
        </p>
      </div>
      <PublishedQueue rows={rows} />
    </div>
  );
}
