import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getMyStoryFolders } from "@/lib/story/story-folders";
import { listMyStories } from "@/lib/story/contributor-queries";
import { DEFAULT_COUNTRY_SLUG, isCountrySlug } from "@/lib/story/countries";
import { StoryFoldersView } from "./story-folders-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storyFolders");
  return { title: t("metaTitle") };
}

/**
 * Contributor-only (gated by app/(contributor)/layout.tsx, same as every
 * other route in this group). Loads the caller's own stories and their
 * current folder once per visit via get_my_story_folders() -- owner-scoped
 * RPC, never trusts anything from the client -- and hands them to the
 * client component that renders the folder list and the tap-first
 * "pick a main story, tick its sub stories" picker.
 *
 * ALL of the caller's stories are passed, each with its country
 * (list_my_stories()'s country_slug, the same owner-scoped read; New
 * Zealand when missing or unknown), like My Stories. The view offers a
 * country filter when they span 2+ countries. That filter is display-only:
 * who may file what is still decided by set_story_parent() (Engineering
 * Rule 2), which has no country rule, so the picker itself only offers sub
 * stories from the main story's own country.
 *
 * Route kept at /my-stories/map (not renamed) so existing links and
 * bookmarks keep working -- only the page's own title/copy changed, from
 * the free-link story map to story folders (2026-10-21).
 */
export default async function StoryFoldersPage() {
  const [stories, mine] = await Promise.all([
    getMyStoryFolders(),
    listMyStories(),
  ]);
  // id -> the story's row from list_my_stories(): its country, plus
  // what the view needs that get_my_story_folders() doesn't return -- the
  // "last updated first" order of the sub story picker, each story's cover
  // thumbnail, and its trip dates and places for the timeline (same
  // owner-scoped read, so no extra round trip and no migration).
  const mineById = new Map(mine.map((s) => [s.id, s] as const));
  return (
    <StoryFoldersView
      stories={stories.flatMap((s) => {
        const row = mineById.get(s.id);
        if (!row) return [];
        return [
          {
            ...s,
            country:
              row.country_slug && isCountrySlug(row.country_slug)
                ? row.country_slug
                : DEFAULT_COUNTRY_SLUG,
            updatedAt: row.updated_at ?? null,
            coverMediaId: row.cover_media_id ?? null,
            coverAltText: row.cover_alt_text ?? null,
            tripStartDate: row.trip_start_date ?? null,
            tripEndDate: row.trip_end_date ?? null,
            regions: row.regions ?? null,
          },
        ];
      })}
    />
  );
}
