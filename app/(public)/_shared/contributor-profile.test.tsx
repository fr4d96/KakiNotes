import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The profile's story cards swipe through each story's published photos,
// like the home page and the Stories tab. Data readers are stubbed: this
// checks the page hands each card its own photos, not the queries.
vi.mock("@/lib/plans/pro-contributors", () => ({
  isProContributor: vi.fn(async () => false),
  getProContributorIds: vi.fn(async () => new Set<string>()),
}));
vi.mock("@/lib/story/public-queries", () => ({
  getPublicContributorDeduped: vi.fn(async () => ({
    contributor_id: "c-1",
    display_name: "Aiman R.",
    avatar_emoji: "🛶",
    bio: "",
    home_country_code: "MY",
    public_slug: "aiman-r",
    published_story_count: 2,
    regions: [],
    tags: [],
    trip_years: [],
  })),
  listContributorPublishedStories: vi.fn(async () => [
    {
      story_id: "s-1",
      slug: "story-one",
      title: "Six months picking fruit in Central Otago",
      excerpt: null,
      published_at: "2025-01-01T00:00:00.000Z",
      trip_year: 2024,
      total_expense_nzd_cents: null,
      attribution_value: "Aiman R.",
      contributor_slug: "aiman-r",
      contributor_avatar_emoji: null,
      cover_image_path: null,
      regions: [],
      tags: [],
    },
    {
      story_id: "s-2",
      slug: "story-two",
      title: "A winter on the Canterbury dairy run",
      excerpt: null,
      published_at: "2024-06-01T00:00:00.000Z",
      trip_year: 2023,
      total_expense_nzd_cents: null,
      attribution_value: "Aiman R.",
      contributor_slug: "aiman-r",
      contributor_avatar_emoji: null,
      cover_image_path: null,
      regions: [],
      tags: [],
    },
  ]),
  listCardPhotoUrlsCached: vi.fn(async (storyId: string) =>
    storyId === "s-1"
      ? ["https://cdn.test/a.jpg", "https://cdn.test/b.jpg"]
      : [],
  ),
}));
vi.mock("@/lib/story/journey-queries", () => ({
  getPublishedContributorJourney: vi.fn(async () => []),
}));

import {
  getPublicContributorDeduped,
  listContributorPublishedStories,
} from "@/lib/story/public-queries";
import { getPublishedContributorJourney } from "@/lib/story/journey-queries";
import { ContributorProfile } from "./contributor-profile";

describe("Contributor profile page", () => {
  it("lets each story card swipe through that story's published photos", async () => {
    const { container } = render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );

    expect(
      screen.getByRole("link", {
        name: "Six months picking fruit in Central Otago",
      }),
    ).toBeInTheDocument();

    const photoLinks = [
      ...container.querySelectorAll<HTMLAnchorElement>('a[tabindex="-1"]'),
    ];
    expect(photoLinks).toHaveLength(2);
    expect(
      photoLinks.map((a) => a.querySelector("img")?.getAttribute("src")),
    ).toEqual(["https://cdn.test/a.jpg", "https://cdn.test/b.jpg"]);
    for (const a of photoLinks) {
      expect(a).toHaveAttribute("href", "/stories/story-one");
    }
  });

  // The newest story leads as a big 4:3 pin across the row; the rest are
  // the compact small cards (4:5), two per row on a phone.
  it("leads with the newest story big and lists the rest as small cards", async () => {
    const { container } = render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );

    const cards = [...container.querySelectorAll("article")];
    expect(cards).toHaveLength(2);
    const grid = cards[0].parentElement!.parentElement!;
    expect(grid).toHaveClass("grid-cols-2");
    expect(cards[0].parentElement).toHaveClass("col-span-2");
    expect(cards[0].querySelector(".aspect-\\[4\\/3\\]")).not.toBeNull();
    expect(cards[1].querySelector(".aspect-\\[4\\/5\\]")).not.toBeNull();
  });

  // Rule 17: the stories here are personal accounts, labelled as such.
  it("labels the stories as personal experience, not advice", async () => {
    render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Published stories" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/not .*advice/i)).toBeInTheDocument();
  });

  it("shows name, a decorative cover banner and the glance strip", async () => {
    const base = await getPublicContributorDeduped("aiman-r", "new-zealand");
    vi.mocked(getPublicContributorDeduped).mockResolvedValueOnce({
      ...base!,
      trip_years: [2024, 2022],
      regions: [{ name: "Otago", name_zh_cn: "奥塔哥" }],
    });
    render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Aiman R." }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("profile-banner")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const glance = document.querySelector('dl[aria-label="At a glance"]')!;
    expect(glance).not.toBeNull();
    expect(glance).toHaveTextContent("Stories");
    expect(glance).toHaveTextContent("Place1");
    expect(glance).toHaveTextContent("Years2022–24");
  });

  // The fix this redesign exists for: a contributor with many stories used
  // to get every distinct tag as a chip. Now six show, most used first, and
  // the rest wait behind a "+N" pill (a native <details>).
  it("caps the topic chips, most frequent first, with a +N pill", async () => {
    const base = await getPublicContributorDeduped("aiman-r", "new-zealand");
    const tags = Array.from(
      { length: 20 },
      (_, i) => `Topic ${String(i).padStart(2, "0")}`,
    );
    vi.mocked(getPublicContributorDeduped).mockResolvedValueOnce({
      ...base!,
      tags,
    });
    const stories = await listContributorPublishedStories("c-1");
    vi.mocked(listContributorPublishedStories).mockResolvedValueOnce(
      stories.map((story) => ({ ...story, tags: ["Topic 19"] })),
    );
    render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );

    const row = screen.getByText("Wrote about").closest("div")!;
    const chips = [...row.querySelectorAll("ul > li")].filter(
      (li) => !li.querySelector("details"),
    );
    expect(chips).toHaveLength(20);
    // Topic 19 is on both stories, so it leads; the rest keep A-Z order.
    expect(chips[0]).toHaveTextContent("Topic 19");
    expect(chips[1]).toHaveTextContent("Topic 00");
    const visible = chips.filter((li) => !li.classList.contains("hidden"));
    expect(visible).toHaveLength(6);
    const pill = row.querySelector("details > summary")!;
    expect(pill).toHaveTextContent("+14");
    expect(pill).toHaveTextContent("Show 14 more topics");
  });

  // Each country is its own catalogue (Rule 10/12): a China profile asks
  // for the contributor and their stories in China only, links its cards
  // into /cn, and never asks for the New Zealand-only journey map.
  it("scopes a China profile to China", async () => {
    vi.mocked(getPublicContributorDeduped).mockClear();
    vi.mocked(listContributorPublishedStories).mockClear();
    vi.mocked(getPublishedContributorJourney).mockClear();

    render(await ContributorProfile({ country: "china", slug: "aiman-r" }));

    expect(getPublicContributorDeduped).toHaveBeenCalledWith(
      "aiman-r",
      "china",
    );
    expect(listContributorPublishedStories).toHaveBeenCalledWith(
      "c-1",
      expect.objectContaining({ countrySlug: "china" }),
    );
    expect(getPublishedContributorJourney).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", {
        name: "Six months picking fruit in Central Otago",
      }),
    ).toHaveAttribute("href", "/cn/stories/story-one");
  });

  it("asks for New Zealand on the New Zealand profile", async () => {
    vi.mocked(getPublicContributorDeduped).mockClear();
    render(
      await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
    );
    expect(getPublicContributorDeduped).toHaveBeenCalledWith(
      "aiman-r",
      "new-zealand",
    );
  });

  describe("bio", () => {
    async function renderWithBio(bio: string | null) {
      const base = await getPublicContributorDeduped("aiman-r", "new-zealand");
      vi.mocked(getPublicContributorDeduped).mockResolvedValue({
        ...base!,
        bio: bio as string,
      });
      try {
        return render(
          await ContributorProfile({ country: "new-zealand", slug: "aiman-r" }),
        );
      } finally {
        vi.mocked(getPublicContributorDeduped).mockResolvedValue(base);
      }
    }

    it("shows the bio as plain text with its line breaks kept", async () => {
      await renderWithBio(
        "Picked apples in Hawke's Bay.\n\nThen a ski season.",
      );
      const bio = screen.getByTestId("contributor-bio");
      // The newline survives to the DOM; whitespace-pre-line shows it.
      expect(bio.textContent).toBe(
        "Picked apples in Hawke's Bay.\n\nThen a ski season.",
      );
      expect(bio).toHaveClass("whitespace-pre-line");
    });

    it("never interprets the bio as HTML", async () => {
      await renderWithBio('<img src=x onerror="alert(1)"><b>bold</b>');
      const bio = screen.getByTestId("contributor-bio");
      expect(bio.querySelector("img, b")).toBeNull();
      expect(bio).toHaveTextContent(
        '<img src=x onerror="alert(1)"><b>bold</b>',
      );
    });

    it.each([
      ["empty", ""],
      ["missing", null],
    ])("hides the bio section when the bio is %s", async (_label, bio) => {
      await renderWithBio(bio);
      expect(screen.queryByTestId("contributor-bio")).not.toBeInTheDocument();
    });
  });
});
