import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MyStoriesView } from "./my-stories-view";
import { ToastProvider } from "@/components/ui/toast";
import { mintPreviewUrlsAction } from "@/app/(contributor)/stories/[id]/media-actions";
import type { MyStoryWithCover } from "@/lib/story/contributor-queries";

// The thumbnail mints a short-lived signed preview URL through a Server
// Action; in a jsdom unit test there is no server, so the action is stubbed
// and only the component's own rendering is under test here.
vi.mock("@/app/(contributor)/stories/[id]/media-actions", () => ({
  // The batched minting every thumbnail and photo strip uses (via
  // lib/story/preview-url-client).
  mintPreviewUrlsAction: vi.fn(async (ids: string[]) =>
    Object.fromEntries(ids.map((id) => [id, { url: `blob:signed-${id}` }])),
  ),
}));

// deleteDraftStoryAction ultimately imports lib/story/mutations.ts, which is
// marked "server-only" -- unimportable from this Client Component test the
// same way the thumbnail action above is, so it's stubbed rather than left
// to transitively pull in a real server module.
vi.mock("./actions", () => ({
  deleteDraftStoryAction: vi.fn(async () => ({ ok: true }) as const),
  discardDraftRevisionAction: vi.fn(async () => ({ ok: true }) as const),
  requestStoryTakedownAction: vi.fn(async () => ({ ok: true }) as const),
  cancelStoryTakedownAction: vi.fn(async () => ({ ok: true }) as const),
}));

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: (href: string) => push(href) }),
}));

// StartRevisionButton calls into the story lifecycle actions, which import
// "server-only" modules -- stubbed for the same reason as ./actions above.
vi.mock("@/app/(contributor)/stories/[id]/preview/actions", () => ({
  startStoryRevisionAction: vi.fn(
    async () =>
      ({
        ok: true,
        revisionId: "66666666-6666-4666-8666-666666666666",
      }) as const,
  ),
}));

// list_my_stories()'s generated row type declares the revision-pointer
// columns non-null (Supabase's generator can't read nullability through a
// RETURNS TABLE), but they really are null for a story with nothing in
// flight -- which is precisely the state several of these tests set up.
type StoryOverrides = Partial<
  Omit<MyStoryWithCover, "current_draft_revision_id" | "published_revision_id">
> & {
  current_draft_revision_id?: string | null;
  published_revision_id?: string | null;
};

function makeStory(overrides: StoryOverrides = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Picking apples in Hawke's Bay",
    excerpt: "Six weeks on an orchard.",
    lifecycle_status: "draft",
    current_draft_revision_id: "22222222-2222-4222-8222-222222222222",
    published_revision_id: null,
    version: 1,
    updated_at: "2026-08-01T00:00:00.000Z",
    regions: [],
    draftRevisionStatus: "draft",
    coverMediaId: "33333333-3333-4333-8333-333333333333",
    coverAltText: "An orchard at dawn",
    mediaIds: ["33333333-3333-4333-8333-333333333333"],
    // 1 is the ordinary, never-submitted-before draft every existing test
    // here assumes unless it says otherwise.
    revisionCount: 1,
    ...overrides,
  } as MyStoryWithCover;
}

// The per-story actions beyond the one primary pill live in a "..." menu:
// open the one belonging to `title` and hand back the menu element.
async function openMenu(
  user: ReturnType<typeof userEvent.setup>,
  title = "Picking apples in Hawke's Bay",
) {
  await user.click(
    screen.getByRole("button", { name: `More actions for ${title}` }),
  );
  return screen.getByRole("menu", { name: `Actions for ${title}` });
}

// This test environment provides no localStorage, so stub a minimal
// in-memory one -- the view reads it synchronously through
// useSyncExternalStore and the "no stored preference" default is exactly
// what's under test.
let store: Record<string, string> = {};

beforeEach(() => {
  push.mockClear();
  // jsdom implements no layout, so Element.prototype.scrollIntoView does not
  // exist -- goToPage() calls it when the page changes.
  Element.prototype.scrollIntoView = vi.fn();
  store = {};
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  });
});

describe("MyStoriesView", () => {
  it("links to trips from md up, leaving phones to the bottom tab bar", () => {
    render(<MyStoriesView stories={[makeStory()]} />);

    const folders = screen.getByRole("link", { name: "Open your trips" });
    expect(folders).toHaveAttribute("href", "/my-stories/map");
    // Phones have a Folders tab in the bottom bar (components/bottom-tab-bar.tsx),
    // so the toolbar icon is hidden there; from md up there is no tab bar and
    // this link is the one way in.
    expect(folders.className).toContain("max-md:hidden");
  });

  describe("phone layout", () => {
    it("names the page in the header on phones and moves New Story into the toolbar", () => {
      render(<MyStoriesView stories={[makeStory()]} />);
      const heading = screen.getByRole("heading", {
        level: 1,
        name: "My Stories",
      });
      // The header shows the title on a phone (components/header-brand.tsx),
      // so the page's own <h1> is screen-reader-only there.
      expect(heading.className).toContain("max-md:sr-only");

      const [desktopPill, phonePlus] = screen.getAllByRole("link", {
        name: "New Story",
      });
      for (const link of [desktopPill, phonePlus]) {
        expect(link).toHaveAttribute("href", "/stories/new");
      }
      // md and up: a labelled pill beside the title, hidden on phones.
      expect(desktopPill.parentElement).toBe(heading.parentElement);
      expect(desktopPill.className).toContain("max-md:hidden");
      // Phones: an accent "+" leading the toolbar, hidden from md up.
      expect(phonePlus.className).toContain("md:hidden");
      expect(phonePlus.className).toContain("bg-accent");
      expect(phonePlus.parentElement).toBe(
        screen.getByRole("link", { name: "Open your trips" }).parentElement,
      );
    });

    it("fits every secondary action into ONE non-scrolling toolbar of icons", () => {
      render(<MyStoriesView stories={[makeStory()]} />);
      const links = [
        ["Open your trips", "/my-stories/map"],
        ["My Photos", "/my-photos"],
        ["Import", "/stories/new/import"],
      ] as const;
      const toolbar = screen.getByRole("link", {
        name: "Open your trips",
      }).parentElement!;
      for (const [name, href] of links) {
        const link = screen.getByRole("link", { name });
        expect(link).toHaveAttribute("href", href);
        expect(link.parentElement).toBe(toolbar);
        // Icon-only on a phone: the name is screen-reader text (shown from
        // md up) plus a tooltip, and the drawn icon is an svg.
        expect(link.querySelector("svg")).not.toBeNull();
        expect(within(link).getByText(name)).toHaveClass("sr-only");
        expect(link).toHaveAttribute("title", name);
      }
      // Nothing in the header scrolls sideways any more.
      let node: HTMLElement | null = toolbar;
      while (node && node.tagName !== "BODY") {
        expect(node.className).not.toContain("overflow-x-auto");
        node = node.parentElement;
      }
    });

    it("keeps the compact grid/list buttons past 44px with a hit-slop", () => {
      render(<MyStoriesView stories={[makeStory()]} />);
      for (const name of ["Grid view", "List view"]) {
        const button = screen.getByRole("button", { name });
        expect(button.className).toContain("h-9");
        expect(button.className).toContain("after:-inset-1");
      }
    });

    it("slides the toggle's selected pill rather than swapping fills", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory()]} />);
      const group = screen.getByRole("group", { name: "View" });
      const thumb = group.querySelector("span[aria-hidden='true']")!;
      expect(thumb.className).toContain("translate-x-full"); // list is default
      expect(thumb.className).toContain("motion-reduce:transition-none");

      await user.click(screen.getByRole("button", { name: "Grid view" }));
      expect(thumb.className).toContain("translate-x-0");
    });

    it("gives the primary action and the more button a 44px target", () => {
      render(
        <MyStoriesView stories={[makeStory({ lifecycle_status: "draft" })]} />,
      );
      const edit = screen.getByRole("link", { name: /^Edit / });
      expect(edit.className).toContain("h-11");
      expect(edit.className).toContain("press");
      const more = screen.getByRole("button", { name: /^More actions for / });
      expect(more.className).toContain("h-11");
      expect(more.className).toContain("w-11");
    });

    it("makes the whole row (and grid card) one link via the title", () => {
      const { unmount } = render(<MyStoriesView stories={[makeStory()]} />);
      const rowTitle = screen.getByRole("link", {
        name: "Picking apples in Hawke's Bay",
      });
      expect(rowTitle.className).toContain("after:inset-0");
      unmount();

      store["kaki-my-stories-view"] = "grid";
      render(<MyStoriesView stories={[makeStory()]} />);
      const cardTitle = screen.getByRole("link", {
        name: "Picking apples in Hawke's Bay",
      });
      expect(cardTitle.className).toContain("after:inset-0");
      expect(cardTitle).toHaveAttribute("href");
    });
  });

  it("defaults to list view when nothing is stored", () => {
    render(<MyStoriesView stories={[makeStory()]} />);

    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("honours a stored grid preference over the list default", () => {
    store["kaki-my-stories-view"] = "grid";

    render(<MyStoriesView stories={[makeStory()]} />);

    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("reuses the cached preview URL when switching between grid and list view, instead of re-minting it", async () => {
    // A mediaId not used by any other test in this file, and a cleared
    // call count -- the module-level preview URL cache in
    // story-cover-thumbnail.tsx is process-wide, so both must be isolated
    // from whatever earlier tests already minted/cached.
    vi.mocked(mintPreviewUrlsAction).mockClear();
    const user = userEvent.setup();
    render(
      <MyStoriesView
        stories={[
          makeStory({ coverMediaId: "99999999-9999-4999-8999-999999999999" }),
        ]}
      />,
    );

    // List view passes no alt text (the title link alongside carries it
    // instead), which gives the resolved <img> an empty accessible name --
    // match on the mocked resolved URL instead of alt text or role.
    const findThumbnail = () =>
      waitFor(() => {
        const img = document.querySelector(
          'img[src="blob:signed-99999999-9999-4999-8999-999999999999"]',
        );
        expect(img).toBeTruthy();
        return img as HTMLImageElement;
      });

    // Initial (list) render mints the URL once.
    await findThumbnail();
    expect(mintPreviewUrlsAction).toHaveBeenCalledTimes(1);

    // Switching to grid remounts the thumbnail in a new <ul> subtree; it
    // should pick up the still-fresh cached URL rather than re-minting.
    await user.click(screen.getByRole("button", { name: "Grid view" }));
    await findThumbnail();
    expect(mintPreviewUrlsAction).toHaveBeenCalledTimes(1);

    // And back to list -- still no additional mint.
    await user.click(screen.getByRole("button", { name: "List view" }));
    await findThumbnail();
    expect(mintPreviewUrlsAction).toHaveBeenCalledTimes(1);
  });

  it("shows a cover thumbnail beside each title in list view", () => {
    render(
      <MyStoriesView
        stories={[
          makeStory(),
          makeStory({
            id: "44444444-4444-4444-8444-444444444444",
            title: "A vineyard season",
            coverMediaId: null,
          }),
        ]}
      />,
    );

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    // Every row leads with a thumbnail -- a real cover once its signed URL
    // resolves, or the no-image placeholder for a story that has none --
    // and it sits before the title in document order.
    for (const row of rows) {
      const thumb = row.querySelector("a[aria-hidden='true']");
      expect(thumb).not.toBeNull();
      expect(
        thumb!.compareDocumentPosition(
          within(row).getByRole("link", { name: /^Edit / }),
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    // A plain draft's title/thumbnail links straight to editing, not preview.
    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toHaveAttribute(
      "href",
      "/stories/11111111-1111-4111-8111-111111111111/edit",
    );
  });

  it("sends a non-draft story's title/thumbnail to preview, not edit", () => {
    render(
      <MyStoriesView
        stories={[makeStory({ lifecycle_status: "published" })]}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toHaveAttribute(
      "href",
      "/stories/11111111-1111-4111-8111-111111111111/preview",
    );
  });

  it("offers Edit only where an edit would actually be accepted", () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({ lifecycle_status: "pending_review" }),
          makeStory({
            id: "44444444-4444-4444-8444-444444444444",
            title: "Awaiting my approval",
            lifecycle_status: "awaiting_contributor_approval",
          }),
        ]}
      />,
    );

    expect(
      screen.queryByRole("link", { name: /^Edit/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Review/ })).toBeInTheDocument();
  });

  // Since 20261213053533_delete_drafts_with_history.sql a draft that went
  // through review once (sent back, rejected, withdrawn) can be deleted by
  // its owner without a moderator -- it was never public. Before, the menu
  // hid Delete for these and the RPC refused them, so they could never go.
  it("offers Delete for a draft with prior review history", async () => {
    render(<MyStoriesView stories={[makeStory({ revisionCount: 2 })]} />);

    await openMenu(userEvent.setup());
    expect(
      screen.getByRole("menuitem", { name: "Delete" }),
    ).toBeInTheDocument();
  });

  it("offers Delete for a rejected story that was never published", async () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "rejected",
            current_draft_revision_id: null,
            draftRevisionStatus: null,
            revisionCount: 1,
          }),
        ]}
      />,
    );

    await openMenu(userEvent.setup());
    expect(
      screen.getByRole("menuitem", { name: "Delete" }),
    ).toBeInTheDocument();
  });

  it("does not offer Delete while a first submission is waiting for review", async () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "draft",
            draftRevisionStatus: "submitted",
          }),
        ]}
      />,
    );

    await openMenu(userEvent.setup());
    expect(
      screen.queryByRole("menuitem", { name: "Delete" }),
    ).not.toBeInTheDocument();
  });

  it("offers Discard draft for a published story's unsubmitted edit, never Delete", async () => {
    const { discardDraftRevisionAction } = await import("./actions");
    const user = userEvent.setup();
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            version: 4,
          }),
        ]}
      />,
    );

    await openMenu(user);
    expect(
      screen.queryByRole("menuitem", { name: "Delete" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Discard draft" }));
    expect(
      screen.getByRole("heading", {
        name: "Discard your unpublished changes?",
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Discard changes" }));

    expect(discardDraftRevisionAction).toHaveBeenCalledWith(
      "11111111-1111-4111-8111-111111111111",
      4,
    );
  });

  it("does not offer Discard draft once the edit is submitted for review", async () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            draftRevisionStatus: "submitted",
          }),
        ]}
      />,
    );

    await openMenu(userEvent.setup());
    expect(
      screen.queryByRole("menuitem", { name: "Discard draft" }),
    ).not.toBeInTheDocument();
  });

  it("offers Delete only for a never-published draft, with a confirm step", async () => {
    const { deleteDraftStoryAction } = await import("./actions");
    const user = userEvent.setup();
    render(
      <MyStoriesView
        stories={[
          makeStory(),
          makeStory({
            id: "44444444-4444-4444-8444-444444444444",
            title: "Already published",
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
          }),
        ]}
      />,
    );

    // Only the plain draft is deletable -- the published story's menu has no
    // Delete.
    await openMenu(user, "Already published");
    expect(
      screen.queryByRole("menuitem", { name: "Delete" }),
    ).not.toBeInTheDocument();
    await user.keyboard("{Escape}");

    await openMenu(user);
    const deleteButton = screen.getByRole("menuitem", { name: "Delete" });
    await user.click(deleteButton);

    expect(
      screen.getByRole("heading", { name: "Delete this story?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByRole("heading", { name: "Delete this story?" }),
    ).not.toBeInTheDocument();

    await user.click(deleteButton);
    await user.click(screen.getByRole("button", { name: "Delete story" }));

    expect(deleteDraftStoryAction).toHaveBeenCalledWith(
      "11111111-1111-4111-8111-111111111111",
      1,
    );
  });

  it("removes a deleted story from the list at once, without waiting for the server", async () => {
    const { deleteDraftStoryAction } = await import("./actions");
    let finish!: (value: { ok: true }) => void;
    vi.mocked(deleteDraftStoryAction).mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <MyStoriesView stories={[makeStory()]} />
      </ToastProvider>,
    );

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete story" }));

    // The server hasn't answered yet, and the story and dialog are already gone.
    expect(
      screen.queryAllByText("Picking apples in Hawke's Bay", {
        selector: "a, a *",
      }),
    ).toHaveLength(0);
    expect(
      screen.queryByRole("heading", { name: "Delete this story?" }),
    ).not.toBeInTheDocument();

    await act(async () => finish({ ok: true }));
  });

  it("puts a story back and says why when its delete is refused", async () => {
    const { deleteDraftStoryAction } = await import("./actions");
    vi.mocked(deleteDraftStoryAction).mockResolvedValueOnce({
      ok: false,
      error: "This draft changed meanwhile.",
    });
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <MyStoriesView stories={[makeStory()]} />
      </ToastProvider>,
    );

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete story" }));

    expect(
      await screen.findByText("This draft changed meanwhile."),
    ).toBeInTheDocument();
    expect(
      screen.queryAllByText("Picking apples in Hawke's Bay", {
        selector: "a, a *",
      }).length,
    ).toBeGreaterThan(0);
  });

  describe("per-story actions menu", () => {
    const published = makeStory({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Already published",
      lifecycle_status: "published",
      published_revision_id: "55555555-5555-4555-8555-555555555555",
      current_draft_revision_id: null,
      draftRevisionStatus: null,
    });

    function menuItemNames(menu: HTMLElement) {
      return within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent);
    }

    it("shows ONE labelled primary action per card and no other action buttons", () => {
      render(<MyStoriesView stories={[makeStory()]} />);
      const row = screen.getByRole("listitem");
      expect(
        within(row).getByRole("link", { name: /^Edit / }),
      ).toHaveTextContent("Edit");
      expect(
        within(row).queryByRole("button", { name: /^(Delete|Take down)/ }),
      ).not.toBeInTheDocument();
      expect(
        within(row).queryByRole("link", { name: /^Preview/ }),
      ).not.toBeInTheDocument();
    });

    it("lists Preview then Delete for an editable draft", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory()]} />);
      const button = screen.getByRole("button", {
        name: "More actions for Picking apples in Hawke's Bay",
      });
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      expect(button).toHaveAttribute("aria-expanded", "false");
      const menu = await openMenu(user);
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(menuItemNames(menu)).toEqual(["Preview", "Delete"]);
    });

    it("leads with Edit and keeps Take down last for a published story", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[published]} />);
      expect(
        screen.getByRole("button", { name: "Edit Already published" }),
      ).toBeInTheDocument();
      const menu = await openMenu(user, "Already published");
      expect(menuItemNames(menu)).toEqual(["Preview", "Take down"]);
    });

    it("makes Review the primary action and offers no menu when nothing else applies", () => {
      render(
        <MyStoriesView
          stories={[
            makeStory({ lifecycle_status: "awaiting_contributor_approval" }),
          ]}
        />,
      );
      expect(screen.getByRole("link", { name: /^Review/ })).toHaveTextContent(
        "Review",
      );
      expect(
        screen.queryByRole("button", { name: /^More actions/ }),
      ).not.toBeInTheDocument();
    });

    it("puts Edit anyway in the menu of a story that is in review", async () => {
      const user = userEvent.setup();
      render(
        <MyStoriesView
          stories={[
            makeStory({
              lifecycle_status: "pending_review",
              draftRevisionStatus: "submitted",
            }),
          ]}
        />,
      );
      expect(screen.getByRole("link", { name: /^Preview/ })).toHaveTextContent(
        "Preview",
      );
      const menu = await openMenu(user);
      expect(menuItemNames(menu)).toEqual(["Edit anyway"]);
    });

    it("closes on Escape and returns focus to the button", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory()]} />);
      const button = screen.getByRole("button", { name: /^More actions for / });
      await openMenu(user);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveFocus();
    });

    it("closes on a click outside, and moves between items with the arrow keys", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory()]} />);
      const menu = await openMenu(user);
      const [preview, del] = within(menu).getAllByRole("menuitem");
      expect(preview).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(del).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(preview).toHaveFocus();
      await user.click(document.body);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("keeps only one menu open at a time", async () => {
      const user = userEvent.setup();
      render(
        <MyStoriesView
          stories={[
            makeStory(),
            makeStory({
              id: "44444444-4444-4444-8444-444444444444",
              title: "Second draft",
            }),
          ]}
        />,
      );
      await openMenu(user, "Second draft");
      await openMenu(user);
      expect(screen.getAllByRole("menu")).toHaveLength(1);
      expect(
        screen.getByRole("menu", {
          name: "Actions for Picking apples in Hawke's Bay",
        }),
      ).toBeInTheDocument();
    });

    it("still asks before deleting, from inside the menu", async () => {
      const { deleteDraftStoryAction } = await import("./actions");
      vi.mocked(deleteDraftStoryAction).mockClear();
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory()]} />);
      await openMenu(user);
      await user.click(screen.getByRole("menuitem", { name: "Delete" }));
      expect(deleteDraftStoryAction).not.toHaveBeenCalled();
      expect(
        screen.getByRole("heading", { name: "Delete this story?" }),
      ).toBeInTheDocument();
    });

    it("opens the actions in a bottom sheet on a phone", async () => {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: (query: string) => ({
          matches: true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
      });
      try {
        const user = userEvent.setup();
        render(<MyStoriesView stories={[makeStory()]} />);
        await user.click(
          screen.getByRole("button", { name: /^More actions for / }),
        );
        const sheet = screen.getByRole("dialog", {
          name: "Actions for Picking apples in Hawke's Bay",
        });
        expect(
          within(sheet).getByRole("menuitem", { name: "Delete" }),
        ).toBeInTheDocument();
      } finally {
        // @ts-expect-error -- jsdom has no matchMedia by default
        delete window.matchMedia;
      }
    });
  });

  describe("taking a published story down", () => {
    const published = makeStory({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Already published",
      lifecycle_status: "published",
      published_revision_id: "55555555-5555-4555-8555-555555555555",
      current_draft_revision_id: null,
      draftRevisionStatus: null,
      version: 7,
    });

    it("offers Take down only on a published story, never on a draft", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[makeStory(), published]} />);

      const publishedMenu = await openMenu(user, "Already published");
      expect(
        within(publishedMenu).getByRole("menuitem", { name: "Take down" }),
      ).toBeInTheDocument();
      expect(
        within(publishedMenu).queryByRole("menuitem", { name: "Delete" }),
      ).not.toBeInTheDocument();
      await user.keyboard("{Escape}");

      // ...and the two destructive actions are never offered on the same
      // story: Delete belongs to the never-published draft, Take down to the
      // published one.
      const draftMenu = await openMenu(user);
      expect(
        within(draftMenu).getByRole("menuitem", { name: "Delete" }),
      ).toBeInTheDocument();
      expect(
        within(draftMenu).queryByRole("menuitem", { name: "Take down" }),
      ).not.toBeInTheDocument();
    });

    it("says what a takedown actually does before doing it, and can be backed out of", async () => {
      const { requestStoryTakedownAction } = await import("./actions");
      vi.mocked(requestStoryTakedownAction).mockClear();
      const user = userEvent.setup();
      render(<MyStoriesView stories={[published]} />);

      await openMenu(user, "Already published");
      await user.click(screen.getByRole("menuitem", { name: "Take down" }));

      expect(requestStoryTakedownAction).not.toHaveBeenCalled();
      expect(
        screen.getByRole("heading", {
          name: "Ask for this story to be taken down?",
        }),
      ).toBeInTheDocument();
      // The two things a contributor cannot work out from the button, and
      // the first one matters most: asking does NOT take the story down.
      // Someone who has just asked will otherwise assume it is already gone.
      expect(
        screen.getByText(/stays public until they do/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/Nothing is deleted/i)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(
        screen.queryByRole("heading", {
          name: "Ask for this story to be taken down?",
        }),
      ).not.toBeInTheDocument();
      expect(requestStoryTakedownAction).not.toHaveBeenCalled();
    });

    it("passes the story's own version through as the concurrency token", async () => {
      const { requestStoryTakedownAction } = await import("./actions");
      vi.mocked(requestStoryTakedownAction).mockClear();
      const user = userEvent.setup();
      render(<MyStoriesView stories={[published]} />);

      await openMenu(user, "Already published");
      await user.click(screen.getByRole("menuitem", { name: "Take down" }));
      await user.click(
        screen.getByRole("button", { name: "Ask for takedown" }),
      );

      await waitFor(() =>
        expect(requestStoryTakedownAction).toHaveBeenCalledWith(
          "44444444-4444-4444-8444-444444444444",
          7,
        ),
      );
    });

    it("shows the reason a takedown was refused instead of failing silently", async () => {
      const { requestStoryTakedownAction } = await import("./actions");
      vi.mocked(requestStoryTakedownAction).mockResolvedValueOnce({
        ok: false,
        error: "This story has already been taken down.",
      });
      const user = userEvent.setup();
      render(
        <ToastProvider>
          <MyStoriesView stories={[published]} />
        </ToastProvider>,
      );

      await openMenu(user, "Already published");
      await user.click(screen.getByRole("menuitem", { name: "Take down" }));
      await user.click(
        screen.getByRole("button", { name: "Ask for takedown" }),
      );

      expect(
        await screen.findByText("This story has already been taken down."),
      ).toBeInTheDocument();
      // The dialog closes rather than sitting there looking busy forever.
      expect(
        screen.queryByRole("heading", {
          name: "Ask for this story to be taken down?",
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe("location filtering", () => {
    const otago = makeStory({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
      title: "A season in Otago",
      regions: [{ region_name: "Otago", destination_name: "Queenstown" }],
    });
    const nelson = makeStory({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
      title: "Nelson apples",
      regions: [{ region_name: "Nelson", destination_name: "Motueka" }],
    });

    it("shows a Region chip row only when the stories span more than one region, and narrows the list", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[otago, nelson]} />);

      const regionGroup = screen.getByRole("group", {
        name: "Filter stories by region",
      });
      expect(
        within(regionGroup).getByRole("button", { name: "Nelson" }),
      ).toBeInTheDocument();
      // Both stories visible before filtering.
      expect(
        screen.getByRole("link", { name: "A season in Otago" }),
      ).toBeInTheDocument();

      await user.click(
        within(regionGroup).getByRole("button", { name: "Otago" }),
      );

      expect(
        screen.getByRole("link", { name: "A season in Otago" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Nelson apples" }),
      ).not.toBeInTheDocument();
    });

    describe("on a phone", () => {
      afterEach(() => {
        // @ts-expect-error -- jsdom has no matchMedia by default
        delete window.matchMedia;
      });

      function pretendPhone() {
        Object.defineProperty(window, "matchMedia", {
          configurable: true,
          writable: true,
          value: (query: string) => ({
            matches: query.includes("max-width"),
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          }),
        });
      }

      it("hosts the one search box in a closed pop-up opened by a search button", async () => {
        pretendPhone();
        const user = userEvent.setup();
        render(<MyStoriesView stories={[otago, nelson]} />);
        const boxes = screen.getAllByRole("searchbox", { hidden: true });
        expect(boxes).toHaveLength(1);
        const popup = document.querySelector("dialog")!;
        expect(popup).toContainElement(boxes[0]);
        expect(popup).not.toHaveAttribute("open");

        const trigger = screen.getByRole("button", {
          name: "Search your stories",
        });
        await user.click(trigger);
        expect(trigger).toHaveAttribute("aria-expanded", "true");
        expect(boxes[0]).toHaveFocus();

        await user.click(screen.getByRole("button", { name: "Done" }));
        expect(trigger).toHaveAttribute("aria-expanded", "false");
      });

      it("closes the pop-up on Enter and keeps searching", async () => {
        pretendPhone();
        const user = userEvent.setup();
        render(<MyStoriesView stories={[otago, nelson]} />);
        const trigger = screen.getByRole("button", {
          name: "Search your stories",
        });
        await user.click(trigger);
        await user.type(
          screen.getByRole("searchbox", { hidden: true }),
          "zzz{Enter}",
        );
        expect(
          screen.getByRole("button", { name: "Search: zzz" }),
        ).toHaveAttribute("aria-expanded", "false");
      });

      it("shows the active search's words on the button", async () => {
        pretendPhone();
        const user = userEvent.setup();
        render(<MyStoriesView stories={[otago, nelson]} />);
        expect(
          screen.getByRole("button", { name: "Search your stories" }),
        ).toHaveTextContent("");
        await user.click(
          screen.getByRole("button", { name: "Search your stories" }),
        );
        await user.type(
          screen.getByRole("searchbox", { hidden: true }),
          "apples",
        );
        // Icon only (no room for the words on a phone toolbar): the label
        // and title carry them, and the button is filled while active.
        const trigger = screen.getByRole("button", { name: "Search: apples" });
        expect(trigger).toHaveTextContent("");
        expect(trigger).toHaveAttribute("title", "Search: apples");
        expect(trigger.className).toContain("bg-foreground");
      });

      it("moves the chip rows into a Filters sheet and badges the active count", async () => {
        Object.defineProperty(window, "matchMedia", {
          configurable: true,
          writable: true,
          value: (query: string) => ({
            matches: query.includes("max-width"),
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          }),
        });
        const user = userEvent.setup();
        render(<MyStoriesView stories={[otago, nelson]} />);

        await user.click(screen.getByRole("button", { name: "Filters" }));
        const sheet = screen.getByRole("dialog", { name: "Filters" });
        const regionGroup = within(sheet).getByRole("group", {
          name: "Filter stories by region",
        });
        // Wrapped, not a sideways scroller, inside the sheet.
        expect(regionGroup.className).toContain("flex-wrap");
        expect(regionGroup.className).not.toContain("overflow-x-auto");

        await user.click(
          within(regionGroup).getByRole("button", { name: "Nelson" }),
        );
        await user.click(
          within(sheet).getByRole("button", { name: "Show 1 story" }),
        );

        expect(
          screen.getByRole("button", { name: "Filters, 1 active" }),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole("link", { name: "A season in Otago" }),
        ).not.toBeInTheDocument();
        expect(
          screen.getByRole("link", { name: "Nelson apples" }),
        ).toBeInTheDocument();
      });
    });

    it("filters on the Destination axis", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[otago, nelson]} />);

      const destinationGroup = screen.getByRole("group", {
        name: "Filter stories by destination",
      });
      await user.click(
        within(destinationGroup).getByRole("button", { name: "Motueka" }),
      );

      expect(
        screen.queryByRole("link", { name: "A season in Otago" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Nelson apples" }),
      ).toBeInTheDocument();
    });

    it("filters on the Tags axis, including a tag the contributor typed", async () => {
      // list_my_stories() resolves each tag to either a lookup row's name or
      // the contributor's own custom_label, so both filter identically here
      // (20260907110000). "cherry picking" below stands for the self-typed
      // kind, which is most of them on this product.
      const user = userEvent.setup();
      const vineyard = makeStory({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaab1",
        title: "Marlborough vines",
        tags: ["vineyard work", "seasonal"],
      });
      const orchard = makeStory({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaab2",
        title: "Otago orchards",
        tags: ["cherry picking"],
      });
      render(<MyStoriesView stories={[vineyard, orchard]} />);

      const tagGroup = screen.getByRole("group", {
        name: "Filter stories by tags",
      });
      await user.click(
        within(tagGroup).getByRole("button", { name: "cherry picking" }),
      );

      expect(
        screen.getByRole("link", { name: "Otago orchards" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Marlborough vines" }),
      ).not.toBeInTheDocument();
    });

    it("renders no Tags row when the contributor has never tagged anything", () => {
      // The same "an axis earns its row" rule the location axes follow -- a
      // control that cannot split the list is not rendered at all.
      render(<MyStoriesView stories={[otago, nelson]} />);
      expect(
        screen.queryByRole("group", { name: "Filter stories by tags" }),
      ).not.toBeInTheDocument();
    });

    it("renders no chip rows when every story shares one region", () => {
      render(
        <MyStoriesView
          stories={[
            otago,
            makeStory({
              id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3",
              title: "Another Otago story",
              regions: [
                { region_name: "Otago", destination_name: "Queenstown" },
              ],
            }),
          ]}
        />,
      );

      expect(
        screen.queryByRole("group", { name: /^Filter stories by/ }),
      ).not.toBeInTheDocument();
    });

    it("clears an active filter", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[otago, nelson]} />);

      const regionGroup = screen.getByRole("group", {
        name: "Filter stories by region",
      });
      await user.click(
        within(regionGroup).getByRole("button", { name: "Otago" }),
      );
      expect(
        screen.queryByRole("link", { name: "Nelson apples" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "CLEAR" }));
      expect(
        screen.getByRole("link", { name: "Nelson apples" }),
      ).toBeInTheDocument();
    });

    it("shows a distinct empty message when a filter matches nothing", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={[otago, nelson]} />);

      const regionGroup = screen.getByRole("group", {
        name: "Filter stories by region",
      });
      const destinationGroup = screen.getByRole("group", {
        name: "Filter stories by destination",
      });
      await user.click(
        within(regionGroup).getByRole("button", { name: "Otago" }),
      );
      await user.click(
        within(destinationGroup).getByRole("button", { name: "Motueka" }),
      );

      expect(
        screen.getByText(/No stories match those filters/i),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/haven't started a story yet/i),
      ).not.toBeInTheDocument();
    });
  });

  it("offers Edit on a published story with nothing in flight, and asks before starting one", async () => {
    const { startStoryRevisionAction } =
      await import("@/app/(contributor)/stories/[id]/preview/actions");
    const user = userEvent.setup();
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            current_draft_revision_id: null,
            draftRevisionStatus: null,
          }),
        ]}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Edit Picking apples in Hawke's Bay",
      }),
    );

    // Nothing has been created yet -- the contributor is asked first, and
    // told the live story stays live.
    expect(startStoryRevisionAction).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Make changes to this story?" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/go live straight away/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Yes, edit it" }));

    await waitFor(() =>
      expect(startStoryRevisionAction).toHaveBeenCalledWith(
        "11111111-1111-4111-8111-111111111111",
      ),
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/stories/11111111-1111-4111-8111-111111111111/edit",
      ),
    );
  });

  it("backs out of starting a revision when the contributor says no", async () => {
    const { startStoryRevisionAction } =
      await import("@/app/(contributor)/stories/[id]/preview/actions");
    vi.mocked(startStoryRevisionAction).mockClear();
    const user = userEvent.setup();
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            current_draft_revision_id: null,
            draftRevisionStatus: null,
          }),
        ]}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Edit Picking apples in Hawke's Bay",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("heading", { name: "Make changes to this story?" }),
    ).not.toBeInTheDocument();
    expect(startStoryRevisionAction).not.toHaveBeenCalled();
  });

  it("swaps plain Edit for a reopen-for-review menu item while a published story's update is with a moderator, and says so", async () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            draftRevisionStatus: "submitted",
          }),
        ]}
      />,
    );

    // lifecycle_status is still "published" -- that is what keeps the live
    // version live -- so the submitted revision is the only signal there is.
    // Scoped to the row: "Published" now names the collapsible section too,
    // so an unscoped getByText matches twice.
    const row = screen.getByRole("listitem");
    expect(within(row).getByText("Published")).toBeInTheDocument();
    // Solid accent, not grey: next to the Published badge a grey chip read
    // as "not under review".
    expect(screen.getByText("Update in review")).toHaveClass(
      "bg-accent",
      "text-accent-foreground",
    );
    // A plain Edit link/button would save straight into a frozen revision, so
    // neither is offered...
    expect(
      screen.queryByRole("link", { name: /^Edit/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Edit (?!anyway)/ }),
    ).not.toBeInTheDocument();
    // ...but the story is not stuck: ReopenForEditingButton offers to pull
    // the submitted revision back out of the queue (from the menu).
    const menu = await openMenu(userEvent.setup());
    expect(
      within(menu).getByRole("menuitem", { name: "Edit anyway" }),
    ).toBeInTheDocument();
  });

  it("keeps Edit available on a published story's unsubmitted update", () => {
    render(
      <MyStoriesView
        stories={[
          makeStory({
            lifecycle_status: "published",
            published_revision_id: "55555555-5555-4555-8555-555555555555",
            draftRevisionStatus: "draft",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Update in progress")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Edit Picking apples in Hawke's Bay" }),
    ).toHaveAttribute(
      "href",
      "/stories/11111111-1111-4111-8111-111111111111/edit",
    );
  });

  // One list in the chosen sort order; the status chips filter it. (These
  // were collapsible status sections until 2026-12-15.)
  function sectioned() {
    return [
      makeStory({
        id: "00000000-0000-4000-8000-000000000001",
        title: "A draft",
        lifecycle_status: "draft",
      }),
      makeStory({
        id: "00000000-0000-4000-8000-000000000002",
        title: "Sent back",
        lifecycle_status: "changes_requested",
      }),
      makeStory({
        id: "00000000-0000-4000-8000-000000000003",
        title: "With a moderator",
        lifecycle_status: "pending_review",
        draftRevisionStatus: "submitted",
      }),
      makeStory({
        id: "00000000-0000-4000-8000-000000000004",
        title: "Live one",
        lifecycle_status: "published",
        current_draft_revision_id: null,
        published_revision_id: "44444444-4444-4444-8444-444444444444",
      }),
    ] as MyStoryWithCover[];
  }

  function statusChip(name: RegExp) {
    return within(
      screen.getByRole("group", { name: "Story status" }),
    ).getByRole("button", { name });
  }

  it("shows every story in one list, with no status sections", async () => {
    render(<MyStoriesView stories={sectioned()} />);

    for (const title of [
      "A draft",
      "Sent back",
      "With a moderator",
      "Live one",
    ]) {
      expect(screen.getByText(title)).toBeVisible();
    }
    expect(
      screen.queryByRole("group", { name: /^(Drafts|In review|Published)$/ }),
    ).not.toBeInTheDocument();
    // A first submission sitting with a moderator is not a dead end: the
    // reopen-for-editing item is offered right there.
    const menu = await openMenu(userEvent.setup(), "With a moderator");
    expect(
      within(menu).getByRole("menuitem", { name: "Edit anyway" }),
    ).toBeInTheDocument();
  });

  it("counts each status on its chip and narrows the list to it", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={sectioned()} />);

    expect(statusChip(/^All ?4$/)).toHaveAttribute("aria-pressed", "true");
    await user.click(statusChip(/^Drafts ?2$/));
    expect(screen.getByText("A draft")).toBeInTheDocument();
    expect(screen.getByText("Sent back")).toBeInTheDocument();
    expect(screen.queryByText("Live one")).not.toBeInTheDocument();

    await user.click(statusChip(/^All ?4$/));
    expect(screen.getByText("Live one")).toBeInTheDocument();
  });

  it("files a private story under Private, not Not published", () => {
    // A private story's lifecycle_status is neither published, nor a review
    // state, nor draft/changes_requested; before it was handled explicitly
    // it fell through to `closed`, which reads as something having gone
    // wrong, when it is exactly what the contributor asked for.
    render(
      <MyStoriesView
        stories={
          [
            ...sectioned(),
            makeStory({
              id: "00000000-0000-4000-8000-000000000005",
              title: "Just for me",
              lifecycle_status: "private",
              published_revision_id: null,
            }),
          ] as MyStoryWithCover[]
        }
      />,
    );

    expect(statusChip(/^Private ?1$/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Not published/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps a published story with an update in review under Published", () => {
    // Engineering Rule 11: the live version stays live for the whole review,
    // so the story counts as Published. The in-flight edit shows as a chip
    // on the row instead.
    render(
      <MyStoriesView
        stories={
          [
            ...sectioned(),
            makeStory({
              id: "00000000-0000-4000-8000-000000000006",
              title: "Live with an update",
              lifecycle_status: "published",
              published_revision_id: "44444444-4444-4444-8444-444444444445",
              current_draft_revision_id: "55555555-5555-4555-8555-555555555555",
              draftRevisionStatus: "submitted",
            }),
          ] as MyStoryWithCover[]
        }
      />,
    );

    expect(statusChip(/^Published ?2$/)).toBeInTheDocument();
    expect(statusChip(/^In review ?1$/)).toBeInTheDocument();
    expect(screen.getByText("Update in review")).toBeInTheDocument();
  });

  it("numbers rows once across the whole list", () => {
    render(<MyStoriesView stories={sectioned()} />);
    expect(screen.getAllByText("01")).toHaveLength(1);
    expect(screen.getByText("04")).toBeInTheDocument();
  });

  // Country chips: only when the contributor's stories span 2+ countries.
  describe("per country", () => {
    const NZ1 = "00000000-0000-4000-8000-0000000000a1";
    const NZ2 = "00000000-0000-4000-8000-0000000000a2";
    const NZ3 = "00000000-0000-4000-8000-0000000000a3";
    const CN1 = "00000000-0000-4000-8000-0000000000b1";

    function twoCountries() {
      return [
        makeStory({
          id: NZ1,
          title: "Kiwi draft",
          country_slug: "new-zealand",
        }),
        makeStory({
          id: NZ2,
          title: "Kiwi draft two",
          country_slug: "new-zealand",
        }),
        makeStory({
          id: NZ3,
          title: "Kiwi live",
          country_slug: "new-zealand",
          lifecycle_status: "published",
          current_draft_revision_id: null,
          published_revision_id: "44444444-4444-4444-8444-444444444444",
        }),
        makeStory({ id: CN1, title: "Beijing days", country_slug: "china" }),
      ] as MyStoryWithCover[];
    }

    function countrySelect() {
      return screen.getByRole("combobox", { name: "Filter by country" });
    }

    it("keeps the first-story message when there are no stories anywhere", () => {
      render(<MyStoriesView stories={[]} />);
      expect(
        screen.getByText(/haven't started a story yet/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Start your first one" }),
      ).toHaveAttribute("href", "/stories/new");
    });

    it("shows no country chips or flags for a one-country contributor", () => {
      render(
        <MyStoriesView
          stories={[
            makeStory({ id: NZ1, country_slug: "new-zealand" }),
            makeStory({ id: NZ2, title: "Two" }),
          ]}
        />,
      );
      expect(
        screen.queryByRole("combobox", { name: "Filter by country" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("🇳🇿")).not.toBeInTheDocument();
    });

    it("offers All countries and one option per country with counts", () => {
      render(<MyStoriesView stories={twoCountries()} />);
      const options = within(countrySelect())
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual([
        "🌏 All countries · 4",
        "🇳🇿 New Zealand · 3",
        "🇨🇳 China · 1",
      ]);
      expect(countrySelect()).toHaveValue("all");
    });

    it("narrows the list and the status chips to the chosen country", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={twoCountries()} />);
      expect(statusChip(/^All ?4$/)).toBeInTheDocument();

      await user.selectOptions(countrySelect(), "china");
      expect(countrySelect()).toHaveValue("china");
      expect(screen.getByText("Beijing days")).toBeInTheDocument();
      expect(screen.queryByText("Kiwi draft")).not.toBeInTheDocument();
      // Only one status left in China, so the status chips are gone.
      expect(
        screen.queryByRole("group", { name: "Story status" }),
      ).not.toBeInTheDocument();

      await user.selectOptions(countrySelect(), "new-zealand");
      expect(screen.queryByText("Beijing days")).not.toBeInTheDocument();
      expect(statusChip(/^All ?3$/)).toBeInTheDocument();
      expect(statusChip(/^Published ?1$/)).toBeInTheDocument();
      expect(statusChip(/^Drafts ?2$/)).toBeInTheDocument();
    });

    it("starts a new story in the chosen country", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={twoCountries()} />);
      const newLink = () =>
        screen
          .getAllByRole("link")
          .find(
            (a) =>
              a.getAttribute("href")?.startsWith("/stories/new?") ||
              a.getAttribute("href") === "/stories/new",
          );
      expect(newLink()).toHaveAttribute("href", "/stories/new");
      await user.selectOptions(countrySelect(), "china");
      expect(newLink()).toHaveAttribute("href", "/stories/new?country=china");
      await user.selectOptions(countrySelect(), "new-zealand");
      expect(newLink()).toHaveAttribute(
        "href",
        "/stories/new?country=new-zealand",
      );
      await user.selectOptions(countrySelect(), "all");
      expect(newLink()).toHaveAttribute("href", "/stories/new");
    });

    it("flags each story with its country, only for multi-country contributors", () => {
      render(<MyStoriesView stories={twoCountries()} />);
      // 3 NZ + 1 CN flags on the rows .
      const rows = screen.getAllByRole("listitem");
      const flagged = rows.filter((li) => li.textContent?.includes("🇳🇿"));
      expect(flagged).toHaveLength(3);
      expect(screen.getAllByTitle("China")).toHaveLength(1);
    });
  });

  describe("photos", () => {
    const ids = [
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    ];

    it("lets a card with several photos swipe through all of them", async () => {
      const { container } = render(
        <MyStoriesView
          stories={[makeStory({ mediaIds: ids, coverMediaId: ids[0] })]}
        />,
      );
      // One strip slot per photo, each linking to the story like the card.
      const slots = container.querySelectorAll<HTMLAnchorElement>(
        '.snap-x > a[tabindex="-1"]',
      );
      expect(slots).toHaveLength(3);
      // The cover's signed URL arrives; the rest wait for a swipe.
      await waitFor(() =>
        expect(slots[0].querySelector("img")?.getAttribute("src")).toBe(
          `blob:signed-${ids[0]}`,
        ),
      );
      expect(slots[1].querySelector("img")).toBeNull();
    });

    it("keeps a single cover as a plain link, with no strip", () => {
      const { container } = render(<MyStoriesView stories={[makeStory()]} />);
      expect(container.querySelector(".snap-x")).toBeNull();
    });
  });

  describe("incremental loading", () => {
    // The shared test setup's observer reports "intersecting" the moment it
    // observes, which would auto-load every batch; default to one that never
    // fires and let the sentinel test drive its own.
    beforeEach(() => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe() {}
          disconnect() {}
          unobserve() {}
        },
      );
    });

    function many(n: number, overrides: StoryOverrides = {}) {
      return Array.from({ length: n }, (_, i) =>
        makeStory({
          id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
          title: `Story ${i + 1}`,
          lifecycle_status: "published",
          published_revision_id: "44444444-4444-4444-8444-444444444444",
          current_draft_revision_id: null,
          coverMediaId: null,
          mediaIds: [],
          ...overrides,
        }),
      );
    }

    it("renders only the first batch, then reveals more on Show more", async () => {
      const user = userEvent.setup();
      render(<MyStoriesView stories={many(30)} />);

      expect(screen.getByText("Story 12")).toBeInTheDocument();
      expect(screen.queryByText("Story 13")).not.toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: "Show more (18 left)" }),
      );
      expect(screen.getByText("Story 24")).toBeInTheDocument();
      expect(screen.queryByText("Story 25")).not.toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: "Show more (6 left)" }),
      );
      expect(screen.getByText("Story 30")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Show more/ }),
      ).not.toBeInTheDocument();
    });

    it("offers no Show more when everything fits in one batch", () => {
      render(<MyStoriesView stories={many(12)} />);
      expect(
        screen.queryByRole("button", { name: /Show more/ }),
      ).not.toBeInTheDocument();
    });

    it("loads the next batch when the sentinel scrolls into view", async () => {
      let trigger: (() => void) | undefined;
      class FakeObserver {
        constructor(cb: IntersectionObserverCallback) {
          trigger = () =>
            cb(
              [{ isIntersecting: true } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe() {}
        disconnect() {}
        unobserve() {}
      }
      vi.stubGlobal("IntersectionObserver", FakeObserver);
      try {
        render(<MyStoriesView stories={many(30)} />);
        expect(screen.queryByText("Story 13")).not.toBeInTheDocument();
        act(() => trigger?.());
        expect(await screen.findByText("Story 24")).toBeInTheDocument();
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("does not mint a cover URL until the card is near the viewport", async () => {
      const observed: Element[] = [];
      class IdleObserver {
        observe(el: Element) {
          observed.push(el);
        }
        disconnect() {}
        unobserve() {}
      }
      vi.stubGlobal("IntersectionObserver", IdleObserver);
      vi.mocked(mintPreviewUrlsAction).mockClear();
      try {
        render(
          <MyStoriesView
            stories={many(3, {
              coverMediaId: "33333333-3333-4333-8333-333333333333",
              mediaIds: ["33333333-3333-4333-8333-333333333333"],
            })}
          />,
        );
        expect(
          observed.filter((el) => el.classList.contains("nf-skeleton")),
        ).toHaveLength(3);
        expect(mintPreviewUrlsAction).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("filters by status chip across the whole list, not just the loaded batch", async () => {
      const user = userEvent.setup();
      const published = many(20);
      const drafts = Array.from({ length: 3 }, (_, i) =>
        makeStory({
          id: `99999999-9999-4999-8999-${String(i).padStart(12, "0")}`,
          title: `Draft ${i + 1}`,
          coverMediaId: null,
          mediaIds: [],
        }),
      );
      render(<MyStoriesView stories={[...drafts, ...published]} />);

      const tabs = screen.getByRole("group", { name: "Story status" });
      expect(
        within(tabs).getByRole("button", { name: /^All ?23$/ }),
      ).toBeInTheDocument();
      await user.click(
        within(tabs).getByRole("button", { name: /^Drafts ?3$/ }),
      );
      expect(screen.getByText("Draft 3")).toBeVisible();
      expect(screen.queryByText("Story 1")).not.toBeInTheDocument();

      await user.click(
        within(tabs).getByRole("button", { name: /^Published ?20$/ }),
      );
      expect(screen.getByText("Story 12")).toBeInTheDocument();
      expect(screen.queryByText("Story 13")).not.toBeInTheDocument();
    });
  });

  it("reorders rows when the sort changes and remembers the choice", async () => {
    const user = userEvent.setup();
    const stories = [
      makeStory({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        title: "Zebra farm",
        lifecycle_status: "published",
        current_draft_revision_id: null,
        published_revision_id: "99999999-9999-4999-8999-999999999991",
        draftRevisionStatus: null,
        updated_at: "2026-09-01T00:00:00.000Z",
      }),
      makeStory({
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        title: "Apple orchard",
        lifecycle_status: "published",
        current_draft_revision_id: null,
        published_revision_id: "99999999-9999-4999-8999-999999999992",
        draftRevisionStatus: null,
        updated_at: "2026-08-01T00:00:00.000Z",
      }),
    ];
    render(<MyStoriesView stories={stories} />);

    const order = () =>
      screen
        .getAllByText(/^(Zebra farm|Apple orchard)$/)
        .map((el) => el.textContent);

    // Default: last edited, newest first -- Zebra (Sept) above Apple (Aug).
    expect(order()[0]).toBe("Zebra farm");

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "title",
    );
    // A new key starts in its natural direction: Title opens A-Z.
    expect(store["kaki-my-stories-sort"]).toBe("title:asc");
    expect(order()[0]).toBe("Apple orchard");

    await user.click(screen.getByRole("button", { name: /Order: A–Z/ }));
    expect(store["kaki-my-stories-sort"]).toBe("title:desc");
    expect(order()[0]).toBe("Zebra farm");
  });
});

describe("MyStoriesView keyword search", () => {
  function published(id: string, overrides: StoryOverrides = {}) {
    return makeStory({
      id,
      lifecycle_status: "published",
      published_revision_id: "55555555-5555-4555-8555-555555555555",
      current_draft_revision_id: null,
      draftRevisionStatus: null,
      coverMediaId: null,
      mediaIds: [],
      ...overrides,
    });
  }
  const apples = published("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1", {
    title: "Picking apples in Hawke's Bay",
    excerpt: "Six weeks on an orchard.",
    regions: [{ region_name: "Hawke's Bay", destination_name: "Hastings" }],
  });
  const bungy = published("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2", {
    title: "Bungy day",
    excerpt: "The Kawarau bridge, finally.",
    regions: [{ region_name: "Otago", destination_name: "Queenstown" }],
    tags: ["adrenaline"],
  });
  const draft = makeStory({
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3",
    title: "Fruit packing notes",
    excerpt: "Still writing this one.",
  });

  const searchBox = () =>
    screen.getByRole("searchbox", { name: "Search your stories" });

  it("keeps the inline search box and no search pop-up on desktop", () => {
    render(<MyStoriesView stories={[makeStory()]} />);
    expect(screen.getByRole("searchbox")).toBeVisible();
    expect(
      document.querySelector('dialog[aria-label="Search your stories"]'),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Search your stories" }),
    ).not.toBeInTheDocument();
  });

  it("has a labelled search box inside a search landmark", () => {
    render(<MyStoriesView stories={[apples, bungy]} />);
    expect(searchBox()).toHaveAttribute("type", "search");
    expect(screen.getByRole("search")).toContainElement(searchBox());
  });

  it("is not shown when the contributor has no stories yet", () => {
    render(<MyStoriesView stories={[]} />);
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });

  it("narrows the list by title, case-insensitively", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy]} />);

    await user.type(searchBox(), "BUNGY");

    expect(screen.getByRole("link", { name: "Bungy day" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/1 STORY/)).toBeInTheDocument();
  });

  it("also matches the summary, place names and tags, every word anywhere", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy]} />);

    await user.type(searchBox(), "orchard");
    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Bungy day" }),
    ).not.toBeInTheDocument();

    await user.clear(searchBox());
    await user.type(searchBox(), "queenstown adrenaline");
    expect(screen.getByRole("link", { name: "Bungy day" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).not.toBeInTheDocument();
  });

  it("works with the status tabs: the counts follow the search", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy, draft]} />);
    const tabs = screen.getByRole("group", { name: "Story status" });
    expect(
      within(tabs).getByRole("button", { name: /Published\s*2/ }),
    ).toBeInTheDocument();

    await user.click(within(tabs).getByRole("button", { name: /Published/ }));
    await user.type(searchBox(), "apples");

    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Bungy day" }),
    ).not.toBeInTheDocument();
    // Only one section has a match, so the tab row (shown only for two or
    // more non-empty sections) steps aside rather than offering empty tabs.
    expect(
      screen.queryByRole("group", { name: "Story status" }),
    ).not.toBeInTheDocument();
  });

  it("works with the filter chips: both must match", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy]} />);
    const regionGroup = screen.getByRole("group", {
      name: "Filter stories by region",
    });
    await user.click(
      within(regionGroup).getByRole("button", { name: "Otago" }),
    );
    await user.type(searchBox(), "apples");

    expect(
      screen.getByText("No stories match “apples”.", { exact: false }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Clear search and filters" }),
    );

    expect(searchBox()).toHaveValue("");
    expect(screen.getByRole("link", { name: "Bungy day" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toBeInTheDocument();
  });

  it("shows a no-match state with a way to clear the search", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy]} />);

    await user.type(searchBox(), "glacier");

    expect(
      screen.getByText("No stories match “glacier”.", { exact: false }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Bungy day" })).toBeNull();

    // Two ways out: the box's own clear button and the empty state's link.
    const clearButtons = screen.getAllByRole("button", {
      name: "Clear search",
    });
    expect(clearButtons).toHaveLength(2);
    await user.click(clearButtons[1]);

    expect(searchBox()).toHaveValue("");
    expect(screen.getByRole("link", { name: "Bungy day" })).toBeInTheDocument();
  });

  it("clears from the box's own button and with Escape, keeping focus in the box", async () => {
    const user = userEvent.setup();
    render(<MyStoriesView stories={[apples, bungy]} />);

    await user.type(searchBox(), "bungy");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(searchBox()).toHaveValue("");
    expect(searchBox()).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();

    await user.type(searchBox(), "bungy{Escape}");
    expect(searchBox()).toHaveValue("");
    expect(
      screen.getByRole("link", { name: "Picking apples in Hawke's Bay" }),
    ).toBeInTheDocument();
  });
});
