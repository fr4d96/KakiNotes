import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/messages/en.json";
import zhCN from "@/i18n/messages/zh-CN.json";
import { setTestLocale } from "@/tests/support/i18n";

const { usePathnameMock, sessionMock, authEvents } = vi.hoisted(() => ({
  // The auth listener the viewer store registers, so a test can sign out.
  authEvents: {
    current: null as null | ((event: string, session: unknown) => void),
  },
  usePathnameMock: vi.fn(() => "/"),
  // Mutable so a test can flip the bar into its signed-in state.
  sessionMock: { current: null as { user: { id: string } } | null },
}));
vi.mock("next/navigation", () => ({ usePathname: usePathnameMock }));

// The real browser client needs NEXT_PUBLIC_SUPABASE_URL/KEY, which are not
// loaded under Vitest -- see components/site-header.test.tsx.
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: sessionMock.current } }),
      onAuthStateChange: (
        callback: (event: string, session: unknown) => void,
      ) => {
        authEvents.current = callback;
        return {
          data: { subscription: { unsubscribe: vi.fn() } },
        };
      },
    },
  }),
}));

import { BottomTabBar } from "./bottom-tab-bar";
import {
  resetViewerIdentityForTests,
  seedViewerIdentity,
} from "@/lib/auth/viewer-identity";

beforeEach(() => {
  window.sessionStorage.clear();
  // The viewer store is tab-wide; each test starts as a fresh tab.
  resetViewerIdentityForTests();
  usePathnameMock.mockReturnValue("/");
  sessionMock.current = null;
});

afterEach(() => {
  setTestLocale("en");
});

function getBar() {
  return screen.getByRole("navigation", { name: "Quick navigation" });
}

describe("BottomTabBar", () => {
  it("renders a labelled nav with Home, Stories, Contributors and Sign in", () => {
    render(<BottomTabBar />);
    const links = Array.from(getBar().querySelectorAll("a")).map((a) => [
      a.textContent,
      a.getAttribute("href"),
    ]);
    expect(links).toEqual([
      ["Home", "/"],
      ["Stories", "/stories"],
      ["Contributors", "/contributors"],
      ["Sign in", "/sign-in"],
    ]);
  });

  it("paints My Stories from the first render when the layout proved a session", () => {
    sessionMock.current = { user: { id: "u1" } };
    usePathnameMock.mockReturnValue("/my-stories");
    render(<BottomTabBar signedInHint />);
    // Synchronous: no "Sign in" flash while getSession() is pending.
    const links = Array.from(getBar().querySelectorAll("a"));
    expect(links.at(-2)).toHaveTextContent("My Stories");
    expect(links.at(-2)).toHaveAttribute("href", "/my-stories");
    // ...and the Profile tab after it, opening the profile screen.
    expect(links.at(-1)).toHaveTextContent("Profile");
    expect(links.at(-1)).toHaveAttribute("href", "/account");
  });

  it("is hidden from md up and when printing, and pads for the home indicator", () => {
    render(<BottomTabBar />);
    expect(getBar()).toHaveClass("md:hidden", "print:hidden", "fixed");
    // The safe-area offset lives in --tab-bar-gap (globals.css).
    expect(getBar()).toHaveClass("nf-tab-bar", "bottom-(--tab-bar-gap)");
  });

  it("marks the tab for the current route with aria-current=page", () => {
    usePathnameMock.mockReturnValue("/stories/some-story");
    render(<BottomTabBar />);
    expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(
      screen.getByRole("link", { name: "Contributors" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks only Home on the home route", () => {
    render(<BottomTabBar />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Stories" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks Sign in on the sign-in page", () => {
    usePathnameMock.mockReturnValue("/sign-in");
    render(<BottomTabBar />);
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("keeps tap targets at least 44px tall", () => {
    render(<BottomTabBar />);
    for (const link of getBar().querySelectorAll("a")) {
      expect(link).toHaveClass("min-h-14");
    }
  });

  it("swaps Sign in for My Stories once a session resolves", async () => {
    sessionMock.current = { user: { id: "user-1" } };
    usePathnameMock.mockReturnValue("/my-stories");
    render(<BottomTabBar />);
    const mine = await screen.findByRole("link", { name: "My Stories" });
    expect(mine).toHaveAttribute("href", "/my-stories");
    expect(mine).toHaveAttribute("aria-current", "page");
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull(),
    );
  });

  it.each([
    "/settings",
    "/my-photos",
    "/account",
    "/account/security",
    "/notifications",
    "/affirmations",
  ])("marks Profile (not My Stories) active on %s when signed in", (path) => {
    sessionMock.current = { user: { id: "user-1" } };
    usePathnameMock.mockReturnValue(path);
    render(<BottomTabBar signedInHint />);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "My Stories" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("shows the viewer's avatar as the Profile tab's icon", async () => {
    seedViewerIdentity({ avatarEmoji: "🥝", role: null });
    render(<BottomTabBar signedInHint />);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveTextContent(
      "🥝",
    );
  });

  it("labels the Profile tab with the viewer's own name", async () => {
    seedViewerIdentity({ avatarEmoji: "🥝", role: null, name: "munny" });
    render(<BottomTabBar signedInHint />);
    const tab = screen.getByRole("link", { name: "Profile, munny" });
    expect(tab).toHaveTextContent("munny");
    expect(tab).not.toHaveTextContent("Profile");
  });

  it("has no Profile tab signed out", () => {
    render(<BottomTabBar />);
    expect(screen.queryByRole("link", { name: "Profile" })).toBeNull();
  });

  it.each([
    "/my-stories",
    "/my-stories/anything",
    "/stories/new",
    "/stories/3f2a/edit",
    "/stories/3f2a/preview",
  ])(
    "marks My Stories (not Stories) active on %s when signed in",
    async (path) => {
      sessionMock.current = { user: { id: "user-1" } };
      usePathnameMock.mockReturnValue(path);
      render(<BottomTabBar />);
      expect(
        await screen.findByRole("link", { name: "My Stories" }),
      ).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("link", { name: "Stories" })).not.toHaveAttribute(
        "aria-current",
      );
    },
  );

  it("keeps the Stories tab on the public reader pages when signed in", async () => {
    sessionMock.current = { user: { id: "user-1" } };
    usePathnameMock.mockReturnValue("/stories/a-public-story");
    render(<BottomTabBar />);
    expect(
      await screen.findByRole("link", { name: "My Stories" }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("points the tabs at the China section under /cn", () => {
    usePathnameMock.mockReturnValue("/cn/stories");
    render(<BottomTabBar />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/cn",
    );
    expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
      "href",
      "/cn/stories",
    );
    expect(screen.getByRole("link", { name: "Contributors" })).toHaveAttribute(
      "href",
      "/cn/contributors",
    );
  });

  it("renders its labels in Chinese when that locale is active", () => {
    setTestLocale("zh-CN");
    render(<BottomTabBar />);
    expect(
      screen.getByRole("navigation", { name: zhCN.nav.tabBar }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: zhCN.nav.home }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: zhCN.nav.signIn }),
    ).toBeInTheDocument();
  });

  // A member has no welcome page (owner decision 2026-12-01): no Home tab,
  // Stories first, and a blue "+" between Folders and My Stories.
  // Owner bug report, 2026-12-03: opening the home-screen app signed in
  // showed Home · Stories · Contributors · Sign in for a few seconds.
  it("paints the member's tabs on a public page from the session cookie, before the session lookup answers", () => {
    document.cookie = "sb-testref-auth-token=base64-x; path=/";
    try {
      sessionMock.current = { user: { id: "u1" } };
      usePathnameMock.mockReturnValue("/stories");
      render(<BottomTabBar />);
      const links = Array.from(getBar().querySelectorAll("a"));
      expect(
        links.map((a) => a.textContent || a.getAttribute("aria-label")),
      ).toEqual(["Stories", "Trips", "New Story", "My Stories", "Profile"]);
      expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    } finally {
      document.cookie =
        "sb-testref-auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    }
  });

  it("drops Home for a member, opening with Stories, and swaps Contributors for Trips", () => {
    sessionMock.current = { user: { id: "u1" } };
    usePathnameMock.mockReturnValue("/my-stories/map");
    render(<BottomTabBar signedInHint />);
    const links = Array.from(getBar().querySelectorAll("a"));
    expect(
      links.map((a) => a.textContent || a.getAttribute("aria-label")),
    ).toEqual(["Stories", "Trips", "New Story", "My Stories", "Profile"]);
    const folders = links[1];
    expect(folders).toHaveAttribute("href", "/my-stories/map");
    // Folders is its own tab, so My Stories is not lit there.
    expect(folders).toHaveAttribute("aria-current", "page");
    expect(links[3]).not.toHaveAttribute("aria-current");
  });

  describe("the + (new story) button", () => {
    it("sits between Folders and My Stories for a member and opens the new-story screen", () => {
      sessionMock.current = { user: { id: "u1" } };
      usePathnameMock.mockReturnValue("/stories");
      render(<BottomTabBar signedInHint />);
      const create = screen.getByRole("link", { name: "New Story" });
      expect(create).toHaveAttribute("href", "/stories/new");
      // An action, not a tab: never marked as the current page.
      expect(create).not.toHaveAttribute("aria-current");
      const items = Array.from(getBar().querySelectorAll("ul > li"));
      expect(items).toHaveLength(5);
      expect(items[2]).toContainElement(create);
    });

    it("is not there for a signed-out visitor, who cannot write", () => {
      usePathnameMock.mockReturnValue("/stories");
      render(<BottomTabBar />);
      expect(
        screen.queryByRole("link", { name: "New Story" }),
      ).not.toBeInTheDocument();
      expect(getBar().querySelectorAll("ul > li")).toHaveLength(4);
    });

    it("is skipped by the sliding bubble: My Stories' bubble sits in column 4 of 5", () => {
      sessionMock.current = { user: { id: "u1" } };
      usePathnameMock.mockReturnValue("/my-stories");
      render(<BottomTabBar signedInHint />);
      const indicator = screen.getByTestId("tab-indicator");
      expect(indicator.style.width).toBe("20%");
      expect(indicator.style.transform).toBe("translateX(300%)");
    });

    it("keeps the bubble under Folders, left of the +", () => {
      sessionMock.current = { user: { id: "u1" } };
      usePathnameMock.mockReturnValue("/my-stories/map");
      render(<BottomTabBar signedInHint />);
      expect(screen.getByTestId("tab-indicator").style.transform).toBe(
        "translateX(100%)",
      );
    });
  });

  // A trip's journey opens from its folder's journey icon: still Folders.
  it("keeps Folders lit on a trip's journey", () => {
    sessionMock.current = { user: { id: "u1" } };
    usePathnameMock.mockReturnValue("/my-stories/journey/abc-123");
    render(<BottomTabBar signedInHint />);
    const links = Array.from(getBar().querySelectorAll("a"));
    expect(links[1]).toHaveAttribute("aria-current", "page");
    expect(links[3]).not.toHaveAttribute("aria-current");
  });

  // In My Stories (a page in neither country) Stories follows the country
  // remembered on this device; a country's own page always wins.
  it("keeps Stories in the remembered country outside both countries", () => {
    document.cookie = "kakinotes-country=china; path=/";
    try {
      sessionMock.current = { user: { id: "u1" } };
      usePathnameMock.mockReturnValue("/my-stories");
      const { unmount } = render(<BottomTabBar signedInHint />);
      let links = Array.from(getBar().querySelectorAll("a"));
      expect(links[0]).toHaveAttribute("href", "/cn/stories");
      unmount();

      usePathnameMock.mockReturnValue("/stories");
      render(<BottomTabBar signedInHint />);
      links = Array.from(getBar().querySelectorAll("a"));
      expect(links[0]).toHaveAttribute("href", "/stories");
    } finally {
      document.cookie = "kakinotes-country=; path=/; max-age=0";
    }
  });

  it("has every message key it uses in both English and Chinese", () => {
    for (const messages of [en, zhCN]) {
      for (const key of [
        "home",
        "stories",
        "contributors",
        "folders",
        "signIn",
        "myStories",
        "newStory",
        "tabBar",
      ] as const) {
        expect(messages.nav[key]).toBeTruthy();
      }
    }
  });

  describe("tab bar hiding", () => {
    // The bar is inert + aria-hidden-equivalent while hidden, so query it by
    // landmark with hidden: true.
    const bar = () =>
      screen.getByRole("navigation", {
        name: "Quick navigation",
        hidden: true,
      });

    it("is visible, with a spacer, on ordinary pages", () => {
      const { container } = render(<BottomTabBar />);
      expect(bar()).toHaveAttribute("data-hidden", "false");
      expect(bar()).not.toHaveAttribute("inert");
      expect(container.querySelector("div[aria-hidden='true']")).not.toBeNull();
    });

    it.each(["/stories/new", "/stories/3f2a/edit"])(
      "is hidden, without a spacer, on %s",
      (path) => {
        usePathnameMock.mockReturnValue(path);
        const { container } = render(<BottomTabBar />);
        expect(bar()).toHaveAttribute("data-hidden", "true");
        expect(bar()).toHaveAttribute("inert");
        expect(container.querySelector("div[aria-hidden='true']")).toBeNull();
      },
    );

    it("stays visible on the story preview and the public story pages", () => {
      for (const path of ["/stories/3f2a/preview", "/stories/some-slug"]) {
        usePathnameMock.mockReturnValue(path);
        const { unmount } = render(<BottomTabBar />);
        expect(bar()).toHaveAttribute("data-hidden", "false");
        unmount();
      }
    });

    it("hides while a text field has focus and returns when it blurs", () => {
      render(
        <>
          <input aria-label="Search" />
          <input type="checkbox" aria-label="Tick" />
          <BottomTabBar />
        </>,
      );
      const input = screen.getByLabelText("Search");
      act(() => input.focus());
      expect(bar()).toHaveAttribute("data-hidden", "true");
      act(() => input.blur());
      expect(bar()).toHaveAttribute("data-hidden", "false");

      // A checkbox raises no keyboard, so it leaves the bar alone.
      act(() => screen.getByLabelText("Tick").focus());
      expect(bar()).toHaveAttribute("data-hidden", "false");
    });

    it("comes back once an option is chosen in a select, which keeps focus", () => {
      render(
        <>
          <select aria-label="Country" defaultValue="a">
            <option value="a">a</option>
            <option value="b">b</option>
          </select>
          <BottomTabBar />
        </>,
      );
      const select = screen.getByLabelText("Country");
      act(() => select.focus());
      expect(bar()).toHaveAttribute("data-hidden", "true");
      fireEvent.change(select, { target: { value: "b" } });
      expect(select).toHaveFocus();
      expect(bar()).toHaveAttribute("data-hidden", "false");
    });

    it("stays for a select that opts out with data-keep-tab-bar", () => {
      render(
        <>
          <select aria-label="Country" data-keep-tab-bar="">
            <option>a</option>
          </select>
          <BottomTabBar />
        </>,
      );
      act(() => screen.getByLabelText("Country").focus());
      expect(bar()).toHaveAttribute("data-hidden", "false");
    });

    it("hides for a textarea, a select and contenteditable too", () => {
      render(
        <>
          <textarea aria-label="Body" />
          <select aria-label="Pick">
            <option>a</option>
          </select>
          <div contentEditable suppressContentEditableWarning tabIndex={0}>
            edit
          </div>
          <BottomTabBar />
        </>,
      );
      for (const el of [
        screen.getByLabelText("Body"),
        screen.getByLabelText("Pick"),
      ]) {
        act(() => el.focus());
        expect(bar()).toHaveAttribute("data-hidden", "true");
        act(() => el.blur());
        expect(bar()).toHaveAttribute("data-hidden", "false");
      }
    });
  });

  describe("animated indicator", () => {
    it("sits under the active tab and moves with it", () => {
      const { rerender } = render(<BottomTabBar />);
      const pill = screen.getByTestId("tab-indicator");
      expect(pill.style.transform).toBe("translateX(0%)");

      usePathnameMock.mockReturnValue("/contributors");
      rerender(<BottomTabBar />);
      expect(pill.style.transform).toBe("translateX(200%)");
      expect(pill.style.opacity).toBe("1");
    });

    it("fades out when no tab matches the route", () => {
      usePathnameMock.mockReturnValue("/about");
      render(<BottomTabBar />);
      expect(screen.getByTestId("tab-indicator").style.opacity).toBe("0");
    });

    it("is decorative and every tab uses the shared press feedback", () => {
      render(<BottomTabBar />);
      expect(screen.getByTestId("tab-indicator")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      for (const link of getBar().querySelectorAll("a")) {
        expect(link).toHaveClass("press");
      }
    });
  });

  describe("tapping the active tab", () => {
    it("scrolls to the top instead of navigating", () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      usePathnameMock.mockReturnValue("/stories");
      render(<BottomTabBar />);
      const notPrevented = fireEvent.click(
        screen.getByRole("link", { name: "Stories" }),
      );
      expect(notPrevented).toBe(false); // preventDefault was called
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
      vi.unstubAllGlobals();
    });

    it("scrolls instantly under reduced motion", () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      render(<BottomTabBar />);
      fireEvent.click(screen.getByRole("link", { name: "Home" }));
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
      vi.unstubAllGlobals();
    });

    it("still navigates when the tab is active but you are deeper in it", () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      usePathnameMock.mockReturnValue("/stories/some-story");
      render(<BottomTabBar />);
      fireEvent.click(screen.getByRole("link", { name: "Stories" }));
      expect(scrollTo).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it("does not hijack a click on another tab", () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      render(<BottomTabBar />);
      fireEvent.click(screen.getByRole("link", { name: "Stories" }));
      expect(scrollTo).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });
  });

  describe("after Back", () => {
    // Owner bug report 2026-12-01: tap Stories on Home, read a story, press
    // Back to Home -- the bar still lit Stories, because the old tap came
    // back to life on the page it had been made on.
    it("lights the page you went back to, not the tab tapped before", () => {
      const { rerender } = render(<BottomTabBar />);
      fireEvent.click(screen.getByRole("link", { name: "Stories" }));
      // The tap lights Stories at once, while its page loads.
      expect(screen.getByRole("link", { name: "Stories" })).toHaveClass(
        "text-accent",
      );

      usePathnameMock.mockReturnValue("/stories/some-story");
      rerender(<BottomTabBar />);

      // Back to Home.
      usePathnameMock.mockReturnValue("/");
      rerender(<BottomTabBar />);
      expect(screen.getByRole("link", { name: "Home" })).toHaveClass(
        "text-accent",
      );
      expect(screen.getByRole("link", { name: "Stories" })).not.toHaveClass(
        "text-accent",
      );
      expect(screen.getByTestId("tab-indicator").style.transform).toBe(
        "translateX(0%)",
      );
    });
  });

  describe("tab memory", () => {
    it("points Stories at the story you left, after moving to Home", () => {
      usePathnameMock.mockReturnValue("/stories/some-story");
      const { rerender } = render(<BottomTabBar />);
      usePathnameMock.mockReturnValue("/");
      rerender(<BottomTabBar />);
      expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
        "href",
        "/stories/some-story",
      );
      // Home is active now, so it links to its root.
      expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
        "href",
        "/",
      );
    });

    it("keeps each country's tab memory separate", () => {
      usePathnameMock.mockReturnValue("/stories/some-story");
      const { rerender } = render(<BottomTabBar />);
      usePathnameMock.mockReturnValue("/cn");
      rerender(<BottomTabBar />);
      expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
        "href",
        "/cn/stories",
      );
    });

    it("pops the active Stories tab from a story back to /stories", () => {
      usePathnameMock.mockReturnValue("/stories/some-story");
      render(<BottomTabBar />);
      const stories = screen.getByRole("link", { name: "Stories" });
      expect(stories).toHaveAttribute("href", "/stories");
      fireEvent.click(stories);
      expect(
        window.sessionStorage.getItem("kakinotes:tab-locations"),
      ).toBeNull();
    });

    it("lights the tapped tab by tab, even when its href is remembered", () => {
      usePathnameMock.mockReturnValue("/stories/some-story");
      const { rerender } = render(<BottomTabBar />);
      usePathnameMock.mockReturnValue("/");
      rerender(<BottomTabBar />);
      const stories = screen.getByRole("link", { name: "Stories" });
      fireEvent.click(stories);
      expect(stories.className).toContain("text-accent");
      expect(
        screen.getByRole("link", { name: "Home" }).className,
      ).not.toContain("text-accent");
    });

    it("restores the saved scroll once the remembered page is showing", async () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      Object.defineProperty(document.documentElement, "scrollHeight", {
        configurable: true,
        value: 5000,
      });
      usePathnameMock.mockReturnValue("/stories/some-story");
      const { rerender } = render(<BottomTabBar />);
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        value: 640,
      });
      // The (rAF-throttled) scroll listener records it for the active tab.
      fireEvent.scroll(window);
      await waitFor(() =>
        expect(window.sessionStorage.getItem("kakinotes:tab-scroll")).toContain(
          "640",
        ),
      );
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        value: 0,
      });
      usePathnameMock.mockReturnValue("/");
      rerender(<BottomTabBar />);
      fireEvent.click(screen.getByRole("link", { name: "Stories" }));
      usePathnameMock.mockReturnValue("/stories/some-story");
      rerender(<BottomTabBar />);
      await waitFor(() =>
        expect(scrollTo).toHaveBeenCalledWith({
          top: 640,
          behavior: "instant",
        }),
      );
      vi.unstubAllGlobals();
      Reflect.deleteProperty(document.documentElement, "scrollHeight");
      Reflect.deleteProperty(window, "scrollY");
    });

    it("forgets every tab's place when the viewer signs out", async () => {
      sessionMock.current = { user: { id: "u1" } };
      seedViewerIdentity({ avatarEmoji: null, role: null });
      usePathnameMock.mockReturnValue("/stories/some-story");
      const { rerender } = render(<BottomTabBar />);
      usePathnameMock.mockReturnValue("/");
      rerender(<BottomTabBar />);
      expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
        "href",
        "/stories/some-story",
      );
      // The auth store reports the session ending.
      act(() => {
        authEvents.current?.("SIGNED_OUT", null);
      });
      await waitFor(() =>
        expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
          "href",
          "/stories",
        ),
      );
      expect(
        window.sessionStorage.getItem("kakinotes:tab-locations"),
      ).toBeNull();
    });
  });

  it.each([
    "/moderation",
    "/editorial/abc",
    "/admin",
    "/connect-drive",
    "/notes/x",
  ])(
    "draws nothing on %s (staff, onboarding and note screens have their own chrome)",
    (path) => {
      usePathnameMock.mockReturnValue(path);
      render(<BottomTabBar />);
      expect(screen.queryByRole("navigation")).toBeNull();
    },
  );

  it("starts signed in on a contributor route without being told", () => {
    sessionMock.current = { user: { id: "u1" } };
    usePathnameMock.mockReturnValue("/my-stories");
    render(<BottomTabBar />);
    expect(
      screen.getByRole("link", { name: "My Stories" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  });

  it("lights the tapped tab at once, before the new page arrives", () => {
    usePathnameMock.mockReturnValue("/stories");
    render(<BottomTabBar />);
    const home = screen.getByRole("link", { name: "Home" });
    fireEvent.click(home);
    expect(home.className).toContain("text-accent");
    // The real page is still Stories until the navigation lands.
    expect(screen.getByRole("link", { name: "Stories" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("a moderator's bar", () => {
  it.each(["/", "/stories", "/account"])(
    "is the moderation one on %s, with nothing to write with",
    (path) => {
      usePathnameMock.mockReturnValue(path);
      sessionMock.current = { user: { id: "u1" } };
      seedViewerIdentity({ avatarEmoji: null, role: "moderator" });
      render(<BottomTabBar />);
      expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual([
        "Overview",
        "Published",
        "Reports",
        "Takedowns",
        "Profile",
      ]);
      expect(screen.getByRole("link", { name: "Published" })).toHaveAttribute(
        "href",
        "/moderation/published",
      );
    },
  );

  it("is not drawn twice on the moderation screens", () => {
    usePathnameMock.mockReturnValue("/moderation/stories");
    seedViewerIdentity({ avatarEmoji: null, role: "moderator" });
    const { container } = render(<BottomTabBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it("leaves an admin's own bar alone", () => {
    seedViewerIdentity({ avatarEmoji: null, role: "admin" });
    render(<BottomTabBar />);
    expect(
      screen.getByRole("link", { name: "My Stories" }),
    ).toBeInTheDocument();
  });
});
