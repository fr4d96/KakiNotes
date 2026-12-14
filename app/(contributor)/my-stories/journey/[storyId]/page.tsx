import { redirect } from "next/navigation";

/**
 * A trip's journey map lived here until 2026-12-14, when Trips became a
 * timeline and pinning stories on a map was dropped (the pins were rarely
 * useful). The address forwards to Trips so old links and bookmarks still
 * land somewhere sensible instead of 404ing.
 */
export default function MyJourneyStoryPage() {
  redirect("/my-stories/map");
}
