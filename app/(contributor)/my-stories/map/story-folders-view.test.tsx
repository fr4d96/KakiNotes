import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { StoryFoldersView } from "./story-folders-view";
import type { StoryFolderEntry } from "@/lib/story/story-folders";

const mockSetStoryParentAction = vi.fn();
vi.mock("./actions", () => ({
  setStoryParentAction: (...args: unknown[]) =>
    mockSetStoryParentAction(...args),
}));

// Each story shows its cover as a mini thumbnail, which mints a signed URL
// through a Server Action; there is no server in jsdom, so it is stubbed.
const mockMintPreviewUrl = vi.fn(async (mediaId: string) => ({
  url: `https://example.test/${mediaId}.jpg`,
}));
vi.mock("@/app/(contributor)/stories/[id]/media-actions", () => ({
  mintPreviewUrlAction: (mediaId: string) => mockMintPreviewUrl(mediaId),
}));

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
  usePathname: () => "/my-stories/map",
}));

function renderView(stories: StoryFolderEntry[]) {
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
): StoryFolderEntry {
  return {
    id,
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    title,
    lifecycleStatus: "published",
    linkable: true,
    parentStoryId,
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
  mockMintPreviewUrl.mockClear();
  refresh.mockReset();
});

/** A trip card's Show/Hide toggle (one trip per test unless named). */
function toggleButton() {
  return screen.getByRole("button", { name: /^(show \d+ stor|hide stories)/i });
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

  it("gives each trip a journey button that opens that trip's journey", () => {
    renderView([kakiman, opotiki]);
    expect(
      screen.getByRole("link", { name: "See the journey of “Kakiman”" }),
    ).toHaveAttribute("href", `/my-stories/journey/${kakiman.id}`);
  });

  // A main story unpublished after filing has no journey page (that page
  // lists published stories only), so it gets no button that would 404,
  // and its title opens the editor instead of a public page.
  it("leaves out the journey button for a trip whose main story is not published", () => {
    const unpublishedMain = { ...kakiman, lifecycleStatus: "unpublished" };
    renderView([unpublishedMain, opotiki]);
    expect(
      screen.queryByRole("link", { name: /See the journey/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open the main story/i }),
    ).toHaveAttribute("href", `/stories/${kakiman.id}/edit`);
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

  it("expands a trip to reveal its sub stories, and collapses again", async () => {
    const user = userEvent.setup();
    renderView([kakiman, opotiki]);

    const toggle = toggleButton();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Show 1 story");
    expect(screen.queryByText("Opotiki Trip")).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("list", {
      name: "Sub stories of “Kakiman”",
    });
    expect(
      within(list).getByRole("link", { name: /opotiki trip/i }),
    ).toHaveAttribute("href", "/stories/opotiki-trip");
    // The main story is the card's own link.
    expect(
      screen.getByRole("link", { name: "Open the main story, “Kakiman”" }),
    ).toHaveAttribute("href", "/stories/kakiman");

    await user.click(toggle);
    expect(screen.queryByText("Opotiki Trip")).not.toBeInTheDocument();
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
    // The new trip shows, already open.
    expect(toggleButton()).toHaveAttribute("aria-expanded", "true");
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
      screen.getByRole("button", { name: "Add stories to “Kakiman”" }),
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
    await waitFor(() =>
      expect(mockMintPreviewUrl).toHaveBeenCalledWith("cover-kakiman"),
    );
    // The collapsed card previews its sub stories' covers too.
    expect(mockMintPreviewUrl).toHaveBeenCalledWith("cover-opotiki");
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
      screen.getByRole("button", { name: "Add stories to “Kakiman”" }),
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
      screen.getByRole("button", { name: "Add stories to “Kakiman”" }),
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

  it("removes a sub story after confirming", async () => {
    const user = userEvent.setup();
    mockSetStoryParentAction.mockResolvedValue({ ok: true });
    renderView([kakiman, opotiki]);

    await user.click(toggleButton());
    await user.click(
      screen.getByRole("button", {
        name: "Remove “Opotiki Trip” from this trip",
      }),
    );
    await user.click(screen.getByRole("button", { name: /^remove$/i }));

    await waitFor(() =>
      expect(mockSetStoryParentAction).toHaveBeenCalledWith(
        opotiki.id,
        null,
        kakiman.id,
      ),
    );
  });

  it("sums drafts up in one line instead of listing them", () => {
    renderView([kakiman, opotiki, draftStory]);
    expect(screen.getByText(/1 draft isn’t shown/i)).toBeInTheDocument();
    expect(screen.queryByText("Untitled story")).not.toBeInTheDocument();
  });
});
