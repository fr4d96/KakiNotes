import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { StoryFoldersView, type TripStory } from "./story-folders-view";
import type { StoryFolderEntry } from "@/lib/story/story-folders";

const mockSetStoryParentAction = vi.fn();
vi.mock("./actions", () => ({
  setStoryParentAction: (...args: unknown[]) =>
    mockSetStoryParentAction(...args),
}));

// Each story shows its cover as a thumbnail, whose signed URL comes from the
// batched Server Action (via lib/story/preview-url-client); there is no
// server in jsdom, so it is stubbed.
const mockMintPreviewUrls = vi.fn(async (mediaIds: string[]) =>
  Object.fromEntries(
    mediaIds.map((id) => [id, { url: `https://example.test/${id}.jpg` }]),
  ),
);
vi.mock("@/app/(contributor)/stories/[id]/media-actions", () => ({
  mintPreviewUrlsAction: (mediaIds: string[]) => mockMintPreviewUrls(mediaIds),
}));

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
  usePathname: () => "/my-stories/map",
}));

function renderView(stories: TripStory[]) {
  return render(
    <ToastProvider>
      <StoryFoldersView stories={stories} />
    </ToastProvider>,
  );
}

function published(
  id: string,
  title: string,
  parentStoryId: string | null = null,
  tripStartDate: string | null = null,
  tripEndDate: string | null = null,
): StoryFolderEntry {
  return {
    id,
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    title,
    lifecycleStatus: "published",
    linkable: true,
    parentStoryId,
    tripStartDate,
    tripEndDate,
  };
}

const kakiman = published("11111111-1111-4111-8111-111111111111", "Kakiman");
const opotiki = published(
  "22222222-2222-4222-8222-222222222222",
  "Opotiki Trip",
  kakiman.id,
);
const tauranga = published(
  "44444444-4444-4444-8444-444444444444",
  "Tauranga Week",
);
const napier = published("55555555-5555-4555-8555-555555555555", "Napier");

const draftStory: StoryFolderEntry = {
  id: "33333333-3333-4333-8333-333333333333",
  slug: "untitled-story",
  title: "Untitled story",
  lifecycleStatus: "draft",
  linkable: false,
  parentStoryId: null,
};

beforeEach(() => {
  mockSetStoryParentAction.mockReset();
  mockMintPreviewUrls.mockClear();
  refresh.mockReset();
});

/** A trip's timeline, by its main story's title. */
function timelineOf(title: string) {
  return screen.getByRole("list", { name: `Timeline of “${title}”` });
}

/** The "Your trips" section, so a title in the loose strip doesn't count. */
function tripsSection() {
  return screen.getByRole("region", { name: "Your trips" });
}

describe("StoryFoldersView", () => {
  // Trips is a bottom tab, so it has no back arrow of its own.
  it("has no back arrow, being a tab", () => {
    renderView([kakiman, opotiki]);
    expect(
      screen.queryByRole("link", { name: /^Back/ }),
    ).not.toBeInTheDocument();
  });

  // The journey map is gone (2026-12-14): no trip links to one any more.
  it("has no journey map link", () => {
    renderView([kakiman, opotiki]);
    expect(
      screen.queryByRole("link", { name: /journey/i }),
    ).not.toBeInTheDocument();
    expect(document.querySelector('a[href^="/my-stories/journey"]')).toBeNull();
  });

  // A main story unpublished after filing has no public page, so its title
  // opens the editor instead, and the trip says it isn't published.
  it("opens an unpublished main story in the editor", () => {
    const unpublishedMain = { ...kakiman, lifecycleStatus: "unpublished" };
    renderView([unpublishedMain, opotiki]);
    expect(
      screen.getByRole("link", { name: /open the main story/i }),
    ).toHaveAttribute("href", `/stories/${kakiman.id}/edit`);
    expect(screen.getByText("Not published")).toBeInTheDocument();
  });

  it("renders an empty state when the contributor has no stories", () => {
    renderView([]);
    expect(screen.getByText(/publish at least one story/i)).toBeInTheDocument();
  });

  it("shows long titles in full, never cut to one line", () => {
    const long = published(
      "77777777-7777-4777-8777-777777777777",
      "Six months picking kiwifruit in Te Puke and everything nobody told me before I arrived",
    );
    const child = { ...opotiki, parentStoryId: long.id };
    const { container } = renderView([long, child]);
    expect(screen.getByText(long.title!)).toBeInTheDocument();
    expect(
      container.querySelector(".truncate, [class*='line-clamp']"),
    ).toBeNull();
  });

  it("lists trips that hold sub stories, and unfiled stories in their own strip", () => {
    renderView([kakiman, opotiki, tauranga]);
    expect(within(tripsSection()).getByText("Kakiman")).toBeInTheDocument();
    expect(
      within(tripsSection()).queryByText("Tauranga Week"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Start a trip with “Tauranga Week”",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 trip")).toBeInTheDocument();
    expect(screen.getByText("1 story inside")).toBeInTheDocument();
    expect(screen.getByText("1 not in a trip")).toBeInTheDocument();
  });

  it("says there are no trips yet when nothing is filed", () => {
    renderView([tauranga, napier]);
    expect(screen.getByText(/no trips yet/i)).toBeInTheDocument();
  });

  it("starts a trip straight from an unfiled story, at step two", async () => {
    const user = userEvent.setup();
    renderView([tauranga, napier]);
    await user.click(
      screen.getByRole("button", { name: "Start a trip with “Napier”" }),
    );
    expect(screen.getByText("Step 2 of 2")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /tauranga week/i }),
    ).not.toBeChecked();
  });

  it("shows each trip as an open timeline, its stops in the order they happened", () => {
    const first = published(
      "a1111111-1111-4111-8111-111111111111",
      "Arrival week",
      kakiman.id,
      "2026-11-02",
      "2026-11-05",
    );
    const later = published(
      "a2222222-2222-4222-8222-222222222222",
      "Kiwifruit season",
      kakiman.id,
      "2026-12-01",
    );
    const undated = published(
      "a3333333-3333-4333-8333-333333333333",
      "Things I packed",
      kakiman.id,
    );
    // Given out of order: the timeline sorts by date, undated last.
    renderView([kakiman, undated, later, first]);

    const list = timelineOf("Kakiman");
    const links = within(list).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/stories/arrival-week",
      "/stories/kiwifruit-season",
      "/stories/things-i-packed",
    ]);
    // Each stop carries its dates; a multi-day one says how long it was.
    expect(links[0]).toHaveTextContent(/2.+5 Nov 2026/);
    expect(links[0]).toHaveTextContent("4 days");
    expect(links[1]).toHaveTextContent("1 Dec 2026");
    expect(links[2]).toHaveTextContent("No dates yet");
    // The trip's header spans the whole trip.
    expect(
      screen.getByRole("link", { name: "Open the main story, “Kakiman”" }),
    ).toHaveTextContent(/2 Nov.+1 Dec 2026/);
    expect(screen.getByText("30 days")).toBeInTheDocument();
    expect(screen.getByText("3 stops")).toBeInTheDocument();
  });

  it("folds a long trip after a few stops, and unfolds it", async () => {
    const user = userEvent.setup();
    const subs = Array.from({ length: 6 }, (_, i) =>
      published(
        `c000000${i}-0000-4000-8000-000000000000`,
        `Day ${i + 1}`,
        kakiman.id,
        `2026-11-0${i + 1}`,
      ),
    );
    renderView([kakiman, ...subs]);

    expect(within(timelineOf("Kakiman")).getAllByRole("link")).toHaveLength(3);
    const more = screen.getByRole("button", { name: "Show 3 more stops" });
    expect(more).toHaveAttribute("aria-expanded", "false");

    await user.click(more);
    expect(within(timelineOf("Kakiman")).getAllByRole("link")).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "Show fewer" }));
    expect(within(timelineOf("Kakiman")).getAllByRole("link")).toHaveLength(3);
  });

  describe("many trips", () => {
    const oldMain = published(
      "d1111111-1111-4111-8111-111111111111",
      "2025 trip",
    );
    const newMain = published(
      "d2222222-2222-4222-8222-222222222222",
      "2026 trip",
    );
    const undatedMain = published(
      "d5555555-5555-4555-8555-555555555555",
      "Someday trip",
    );
    const stories = [
      oldMain,
      undatedMain,
      newMain,
      published(
        "d3333333-3333-4333-8333-333333333333",
        "Old stop",
        oldMain.id,
        "2025-03-01",
        "2025-03-04",
      ),
      published(
        "d4444444-4444-4444-8444-444444444444",
        "New stop",
        newMain.id,
        "2026-07-28",
        "2026-08-02",
      ),
      published(
        "d6666666-6666-4666-8666-666666666666",
        "Undated stop",
        undatedMain.id,
      ),
    ];
    const row = (name: RegExp) =>
      screen.getByRole("button", { name, expanded: false });

    const chip = (name: RegExp) => screen.getByRole("button", { name });

    it("lists every trip at first, under All, with a chip per year", () => {
      renderView(stories);
      const chips = within(
        screen.getByRole("group", { name: "Trips by year" }),
      ).getAllByRole("button");
      expect(chips.map((c) => c.getAttribute("aria-label"))).toEqual([
        "All, 3 trips",
        "2026, 1 trip",
        "2025, 1 trip",
        "No dates, 1 trip",
      ]);
      expect(chips[0]).toHaveAttribute("aria-pressed", "true");
      // The newest trip open, the rest as rows.
      expect(timelineOf("2026 trip")).toBeInTheDocument();
      expect(row(/^2025 trip/)).toBeInTheDocument();
    });

    it("switches year, opening that year's newest trip", async () => {
      const user = userEvent.setup();
      renderView(stories);
      await user.click(chip(/^2025,/));
      expect(chip(/^2025,/)).toHaveAttribute("aria-pressed", "true");
      expect(timelineOf("2025 trip")).toBeInTheDocument();
      expect(
        within(tripsSection()).queryByText("2026 trip"),
      ).not.toBeInTheDocument();

      await user.click(chip(/^No dates,/));
      expect(timelineOf("Someday trip")).toBeInTheDocument();

      // Back to All: everything again, the newest trip open.
      await user.click(chip(/^All,/));
      expect(timelineOf("2026 trip")).toBeInTheDocument();
      expect(row(/^Someday trip/)).toBeInTheDocument();
    });

    it("shows every trip under All, one open and the rest as rows", () => {
      renderView(stories);
      expect(timelineOf("2026 trip")).toBeInTheDocument();
      // A closed row still says when and how big the trip was.
      expect(row(/^2025 trip/)).toHaveTextContent(/Mar 2025.*4 days.*1 stop/);
      expect(row(/^Someday trip/)).toHaveTextContent("No dates");
    });

    it("opens a tapped trip and closes the one that was open", async () => {
      const user = userEvent.setup();
      renderView(stories);
      await user.click(row(/^2025 trip/));

      expect(timelineOf("2025 trip")).toBeInTheDocument();
      expect(
        screen.queryByRole("list", { name: "Timeline of “2026 trip”" }),
      ).not.toBeInTheDocument();
      // Focus follows to the card that replaced the tapped row.
      expect(
        screen.getByRole("link", { name: "Open the main story, “2025 trip”" }),
      ).toHaveFocus();

      // Close leaves every trip a row, focus on the row it became.
      await user.click(
        screen.getByRole("button", { name: "Close “2025 trip”" }),
      );
      expect(
        screen.queryByRole("list", { name: /^Timeline of/ }),
      ).not.toBeInTheDocument();
      expect(row(/^2025 trip/)).toHaveFocus();
    });

    it("has no year chips with only one year of trips", () => {
      renderView([kakiman, opotiki]);
      expect(
        screen.queryByRole("group", { name: "Trips by year" }),
      ).not.toBeInTheDocument();
    });

    it("opens every trip a search matches", async () => {
      const user = userEvent.setup();
      const more = Array.from({ length: 3 }, (_, i) =>
        published(`e000000${i}-0000-4000-8000-000000000000`, `Extra ${i}`),
      );
      const moreSubs = more.map((m, i) =>
        published(
          `f000000${i}-0000-4000-8000-000000000000`,
          `Extra stop ${i}`,
          m.id,
        ),
      );
      renderView([...stories, ...more, ...moreSubs]);
      await user.type(
        screen.getByRole("searchbox", { name: "Find a trip" }),
        "stop",
      );
      expect(
        screen.getAllByRole("list", { name: /^Timeline of/ }),
      ).toHaveLength(6);
      // Nothing to close while the search holds them open.
      expect(
        screen.queryByRole("button", { name: /^Close/ }),
      ).not.toBeInTheDocument();
    });
  });

  it("finds a trip by a sub story's title once there are many trips", async () => {
    const user = userEvent.setup();
    const mains = Array.from({ length: 5 }, (_, i) =>
      published(`a000000${i}-0000-4000-8000-000000000000`, `Main ${i}`),
    );
    const subs = mains.map((m, i) =>
      published(`b000000${i}-0000-4000-8000-000000000000`, `Stop ${i}`, m.id),
    );
    renderView([...mains, ...subs]);
    await user.type(
      screen.getByRole("searchbox", { name: "Find a trip" }),
      "stop 3",
    );
    expect(within(tripsSection()).getByText("Main 3")).toBeInTheDocument();
    expect(
      within(tripsSection()).queryByText("Main 1"),
    ).not.toBeInTheDocument();
    // A match opens the trip so the matching story is in view.
    expect(screen.getByText("Stop 3")).toBeInTheDocument();
  });

  it("picks a main story, then files the ticked sub stories under it", async () => {
    const user = userEvent.setup();
    mockSetStoryParentAction.mockResolvedValue({ ok: true });
    renderView([tauranga, napier, kakiman]);

    await user.click(screen.getByRole("button", { name: /new trip/i }));
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^tauranga week/i }));
    await user.click(screen.getByRole("checkbox", { name: /napier/i }));
    await user.click(screen.getByRole("checkbox", { name: /kakiman/i }));
    await user.click(
      screen.getByRole("button", { name: /save · 2 sub stories/i }),
    );

    await waitFor(() =>
      expect(mockSetStoryParentAction).toHaveBeenCalledTimes(2),
    );
    expect(mockSetStoryParentAction).toHaveBeenCalledWith(
      napier.id,
      tauranga.id,
      null,
    );
    expect(mockSetStoryParentAction).toHaveBeenCalledWith(
      kakiman.id,
      tauranga.id,
      null,
    );
    expect(
      await screen.findByText(/saved “tauranga week” with 2 sub stories/i),
    ).toBeInTheDocument();
    // The new trip shows straight away, as a timeline.
    expect(
      within(timelineOf("Tauranga Week")).getAllByRole("link"),
    ).toHaveLength(2);
  });

  it("keeps Save disabled until something changes", async () => {
    const user = userEvent.setup();
    renderView([tauranga, napier]);
    await user.click(screen.getByRole("button", { name: /new trip/i }));
    await user.click(screen.getByRole("button", { name: /^tauranga week/i }));
    expect(
      screen.getByRole("button", { name: /save · no sub stories/i }),
    ).toBeDisabled();
  });

  it("opens a trip with its current sub stories ticked, and unticking removes one", async () => {
    const user = userEvent.setup();
    mockSetStoryParentAction.mockResolvedValue({ ok: true });
    renderView([kakiman, opotiki, napier]);
    await user.click(
      screen.getByRole("button", {
        name: "Add or remove stories in “Kakiman”",
      }),
    );

    const opotikiBox = screen.getByRole("checkbox", { name: /opotiki trip/i });
    expect(opotikiBox).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /napier/i })).not.toBeChecked();

    await user.click(opotikiBox);
    await user.click(
      screen.getByRole("button", { name: /save · no sub stories/i }),
    );
    await waitFor(() =>
      expect(mockSetStoryParentAction).toHaveBeenCalledWith(
        opotiki.id,
        null,
        kakiman.id,
      ),
    );
    expect(mockSetStoryParentAction).toHaveBeenCalledTimes(1);
  });

  it("shows the trip's cover and its sub stories' covers as decoration", async () => {
    const { container } = renderView([
      { ...kakiman, coverMediaId: "cover-kakiman" },
      { ...opotiki, coverMediaId: "cover-opotiki" },
    ]);
    // Every cover on screen is asked for in ONE batched call, not one
    // Server Action per photo in a row.
    await waitFor(() =>
      expect(mockMintPreviewUrls).toHaveBeenCalledWith(
        expect.arrayContaining(["cover-kakiman", "cover-opotiki"]),
      ),
    );
    expect(mockMintPreviewUrls).toHaveBeenCalledTimes(1);
    // Decorative: links are named by titles, not photos.
    await waitFor(() =>
      expect(
        container.querySelector('img[src$="cover-kakiman.jpg"]'),
      ).toHaveAttribute("alt", ""),
    );
  });

  it("lists sub story candidates last updated first, not A-Z", async () => {
    const user = userEvent.setup();
    const stamp = (s: StoryFolderEntry, updatedAt: string) => ({
      ...s,
      updatedAt,
    });
    const hamilton = published(
      "66666666-6666-4666-8666-666666666666",
      "Hamilton",
    );
    renderView([
      kakiman,
      opotiki,
      stamp(napier, "2026-11-01T00:00:00Z"),
      stamp(tauranga, "2026-11-18T00:00:00Z"),
      stamp(hamilton, "2026-11-10T00:00:00Z"),
    ]);
    await user.click(
      screen.getByRole("button", {
        name: "Add or remove stories in “Kakiman”",
      }),
    );

    // Its current sub story stays first (ticked), then newest-updated.
    expect(
      screen
        .getAllByRole("checkbox")
        .map((box) => box.closest("label")!.textContent),
    ).toEqual(["Opotiki Trip", "Tauranga Week", "Hamilton", "Napier"]);
  });

  it("offers neither the main story nor drafts as sub stories", async () => {
    const user = userEvent.setup();
    renderView([kakiman, opotiki, napier, draftStory]);
    await user.click(
      screen.getByRole("button", {
        name: "Add or remove stories in “Kakiman”",
      }),
    );

    expect(
      screen.getByRole("checkbox", { name: /napier/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: /kakiman/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: /untitled story/i }),
    ).not.toBeInTheDocument();
  });

  it("rolls back a refused filing and shows the error", async () => {
    const user = userEvent.setup();
    mockSetStoryParentAction.mockResolvedValue({
      ok: false,
      error: "This story already has sub stories.",
    });
    renderView([tauranga, napier]);

    await user.click(screen.getByRole("button", { name: /new trip/i }));
    await user.click(screen.getByRole("button", { name: /^tauranga week/i }));
    await user.click(screen.getByRole("checkbox", { name: /napier/i }));
    await user.click(
      screen.getByRole("button", { name: /save · 1 sub story/i }),
    );

    expect(
      await screen.findByText("This story already has sub stories."),
    ).toBeInTheDocument();
    expect(screen.getByText(/no trips yet/i)).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sums drafts up in one line instead of listing them", () => {
    renderView([kakiman, opotiki, draftStory]);
    expect(screen.getByText(/1 draft isn’t shown/i)).toBeInTheDocument();
    expect(screen.queryByText("Untitled story")).not.toBeInTheDocument();
  });

  describe("country filter", () => {
    const cnMain = {
      ...published("66666666-6666-4666-8666-666666666666", "Beijing Hub"),
      country: "china" as const,
    };
    const cnSub = {
      ...published(
        "77777777-7777-4777-8777-777777777777",
        "Great Wall Day",
        cnMain.id,
      ),
      country: "china" as const,
    };
    const cnLoose = {
      ...published("88888888-8888-4888-8888-888888888888", "Shanghai Walk"),
      country: "china" as const,
    };

    it("is hidden when every story is from one country", () => {
      renderView([kakiman, opotiki, napier]);
      expect(
        screen.queryByLabelText("Filter by country"),
      ).not.toBeInTheDocument();
    });

    it("narrows trips and loose stories to the chosen country", async () => {
      const user = userEvent.setup();
      renderView([kakiman, opotiki, napier, cnMain, cnSub, cnLoose]);
      expect(screen.getByLabelText("Filter by country")).toHaveValue("all");
      expect(tripsSection()).toHaveTextContent("Beijing Hub");
      expect(tripsSection()).toHaveTextContent("Kakiman");

      await user.selectOptions(screen.getByLabelText("Filter by country"), [
        "china",
      ]);
      expect(tripsSection()).toHaveTextContent("Beijing Hub");
      expect(tripsSection()).not.toHaveTextContent("Kakiman");
      expect(
        screen.getByRole("button", {
          name: "Start a trip with “Shanghai Walk”",
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Start a trip with “Napier”" }),
      ).not.toBeInTheDocument();
    });

    it("only offers sub stories from the main story's own country, whatever the filter", async () => {
      const user = userEvent.setup();
      renderView([kakiman, opotiki, napier, cnMain, cnSub, cnLoose]);
      // Filter left on "all": a New Zealand trip still never offers China.
      await user.click(
        screen.getByRole("button", {
          name: "Add or remove stories in “Kakiman”",
        }),
      );
      expect(
        screen.getByRole("checkbox", { name: /napier/i }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("checkbox", { name: /shanghai walk/i }),
      ).not.toBeInTheDocument();
    });
  });
});
