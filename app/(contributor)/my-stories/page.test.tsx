import { describe, expect, it, vi } from "vitest";

// My Stories hands the view ALL of the caller's stories, every country; the
// view narrows by country chip. Data readers are stubbed: this checks which
// stories the page hands the view.
vi.mock("@/lib/story/contributor-queries", () => ({
  listMyStoriesWithCovers: vi.fn(async () => [
    { id: "nz-1", country_slug: "new-zealand" },
    { id: "nz-2", country_slug: "new-zealand" },
    { id: "cn-1", country_slug: "china" },
  ]),
}));
vi.mock("@/lib/story/mutations", () => ({
  listMyTakedownRequests: vi.fn(async () => []),
}));
vi.mock("@/lib/plans/get-my-plan", () => ({
  getMyPlan: vi.fn(async () => ({
    plan: "free",
    proUntil: null,
    isStaff: false,
    storiesOwned: 3,
    storyLimit: 20,
    imagesPerStoryLimit: 12,
  })),
}));
vi.mock("@/lib/plans/stats", () => ({
  getMyStoryStats: vi.fn(async () => new Map()),
}));
vi.mock("./my-stories-view", () => ({ MyStoriesView: () => null }));
vi.mock("./submission-toast", () => ({ SubmissionToast: () => null }));

import MyStoriesPage from "./page";

type ViewProps = {
  stories: { id: string }[];
  country?: unknown;
  hasStoriesElsewhere?: unknown;
};

async function viewProps(): Promise<ViewProps> {
  const tree = await MyStoriesPage();
  const children = (tree.props as { children: React.ReactElement[] }).children;
  return children[1].props as ViewProps;
}

describe("My Stories page", () => {
  it("hands the view every story, whatever the country", async () => {
    const props = await viewProps();
    expect(props.stories.map((s) => s.id)).toEqual(["nz-1", "nz-2", "cn-1"]);
  });

  it("no longer passes a country or a stories-elsewhere flag", async () => {
    const props = await viewProps();
    expect(props).not.toHaveProperty("country");
    expect(props).not.toHaveProperty("hasStoriesElsewhere");
  });
});
