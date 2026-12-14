import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The Journey tab shares the Stories tab's hero (components/contributor/
// profile-hero.tsx). Data readers are stubbed with fictional values; the
// map itself is stubbed, it has its own tests.
vi.mock("@/lib/story/public-queries", () => ({
  getPublicContributorDeduped: vi.fn(async () => ({
    contributor_id: "c-1",
    display_name: "Aiman R.",
    avatar_emoji: "🛶",
    bio: "Picked apples, then a ski season.",
    home_country_code: "MY",
    public_slug: "aiman-r",
    published_story_count: 3,
    regions: [
      { name: "Otago", name_zh_cn: null },
      { name: "Canterbury", name_zh_cn: null },
    ],
    tags: ["Fruit picking"],
    trip_years: [2024, 2023],
  })),
  listContributorPublishedStories: vi.fn(async () => [
    {
      cover_image_path: null,
      cover_media_id: "m-1",
      cover_storage_backend: "google_drive",
    },
    {
      cover_image_path: null,
      cover_media_id: null,
      cover_storage_backend: null,
    },
  ]),
}));
vi.mock("@/lib/story/journey-queries", () => ({
  getPublishedContributorJourney: vi.fn(async () => [{ story_id: "s-1" }]),
}));
vi.mock("@/lib/journey/contributor-journey", () => ({
  buildJourneyStops: vi.fn(() => [{ id: "s-1" }]),
}));
vi.mock("@/components/story/journey-map", () => ({
  JourneyMap: () => <div data-testid="journey-map" />,
}));

import { listContributorPublishedStories } from "@/lib/story/public-queries";
import { ContributorJourney } from "./contributor-journey";

describe("Contributor journey page", () => {
  it("shows the same hero as the profile above the tabs and the map", async () => {
    const { container } = render(
      await ContributorJourney({ country: "new-zealand", slug: "aiman-r" }),
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Aiman R." }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("contributor-bio")).toHaveTextContent(
      "Picked apples, then a ski season.",
    );
    const glance = container.querySelector('dl[aria-label="At a glance"]');
    expect(glance).toHaveTextContent("Stories3");
    expect(glance).toHaveTextContent("Places2");
    expect(glance).toHaveTextContent("Years2023–24");

    // The banner uses the stories' public card covers only, aria-hidden.
    const banner = screen.getByTestId("profile-banner");
    expect(banner).toHaveAttribute("aria-hidden", "true");
    expect(banner.querySelector("img")).toHaveAttribute("src", "/media/m-1");
    expect(listContributorPublishedStories).toHaveBeenCalledWith(
      "c-1",
      expect.objectContaining({ countrySlug: "new-zealand" }),
    );

    expect(screen.getByRole("link", { name: "Journey" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByTestId("journey-map")).toBeInTheDocument();
  });

  it("still renders when the covers cannot be read", async () => {
    vi.mocked(listContributorPublishedStories).mockRejectedValueOnce(
      new Error("down"),
    );
    render(
      await ContributorJourney({ country: "new-zealand", slug: "aiman-r" }),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Aiman R." }),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("profile-banner").querySelector("img"),
    ).toBeNull();
  });
});
