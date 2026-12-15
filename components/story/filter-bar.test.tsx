import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/stories",
}));

import { FilterBar, SEARCH_DEBOUNCE_MS } from "./filter-bar";

/** The one `q` field: inline from md up, in the closed pop-up on a phone. */
function searchBox() {
  return screen.getByRole("searchbox", { hidden: true });
}

const regions = [{ id: "r1", name: "Hawke's Bay" }];
const destinations = [{ id: "d1", name: "Hastings", regionId: "r1" }];
const tags = [
  { id: "t1", name: "Fruit picking" },
  { id: "t2", name: "Rural" },
];

describe("FilterBar", () => {
  it("leaves out the NZ$ cost bands for a country that doesn't record NZD", () => {
    render(
      <FilterBar
        regions={regions}
        destinations={destinations}
        tags={tags}
        current={{}}
        showCostBands={false}
      />,
    );
    expect(screen.queryByLabelText(/reported cost/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/cost availability/i)).toBeInTheDocument();
  });

  it("labels Malaysia's cost bands in ringgit, never NZ$", () => {
    render(
      <FilterBar
        regions={regions}
        destinations={destinations}
        tags={tags}
        current={{}}
        costBandCurrency="MYR"
      />,
    );
    const select = screen.getByLabelText(/reported cost/i);
    expect(
      within(select).getByRole("option", { name: "Under RM5k" }),
    ).toBeInTheDocument();
    expect(within(select).queryByText(/NZ\$/)).not.toBeInTheDocument();
  });

  it("renders every filter field with its options", () => {
    render(
      <FilterBar
        regions={regions}
        destinations={destinations}
        tags={tags}
        current={{}}
      />,
    );

    expect(searchBox()).toBeInTheDocument();
    expect(screen.getByLabelText(/region/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/destination/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^tag$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/trip year/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/travel style/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/reported cost/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/cost availability/i)).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Hawke's Bay" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Fruit picking" }),
    ).toBeInTheDocument();
  });

  it("submits as a native GET form to /stories, never client-side fetch", () => {
    render(
      <FilterBar
        regions={regions}
        destinations={destinations}
        tags={tags}
        current={{}}
      />,
    );

    const form = screen
      .getByRole("button", { name: /apply filters/i })
      .closest("form");
    expect(form).toHaveAttribute("method", "get");
    expect(form).toHaveAttribute("action", "/stories");
  });

  it("the clear control links back to /stories with no filters carried over", () => {
    render(
      <FilterBar
        regions={regions}
        destinations={destinations}
        tags={tags}
        current={{ region: "r1", q: "apples" }}
      />,
    );

    expect(screen.getByRole("link", { name: /clear/i })).toHaveAttribute(
      "href",
      "/stories",
    );
  });

  describe("on a phone", () => {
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
    afterEach(() => {
      // @ts-expect-error -- jsdom has no matchMedia by default; remove the stub
      delete window.matchMedia;
    });

    function renderBar() {
      return render(
        <FilterBar
          regions={regions}
          destinations={destinations}
          tags={tags}
          current={{ region: "r1", q: "apples" }}
        />,
      );
    }

    it("opens the filters as a bottom sheet with Apply and Clear pinned in it", () => {
      pretendPhone();
      renderBar();
      const trigger = screen.getByRole("button", { name: "Filters" });
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      // Nothing is open yet: neither the filters sheet nor the search pop-up.
      for (const dialog of document.querySelectorAll("dialog")) {
        expect(dialog).not.toHaveAttribute("open");
      }

      fireEvent.click(trigger);

      const sheet = screen.getByRole("dialog", { name: "Filters" });
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(within(sheet).getByLabelText(/region/i)).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: /apply filters/i }),
      ).toHaveAttribute("type", "submit");
      expect(
        within(sheet).getByRole("link", { name: /clear/i }),
      ).toHaveAttribute("href", "/stories");
    });

    it("keeps the same native GET form: sheet fields and the search box share one form", () => {
      pretendPhone();
      renderBar();
      fireEvent.click(screen.getByRole("button", { name: "Filters" }));

      const apply = screen.getByRole("button", { name: /apply filters/i });
      const form = apply.closest("form");
      expect(form).toHaveAttribute("method", "get");
      expect(form).toHaveAttribute("action", "/stories");
      expect(form).toContainElement(searchBox());
      expect(form).toContainElement(screen.getByLabelText(/region/i));
      // One copy of each field, never a sheet AND an inline duplicate.
      expect(screen.getAllByLabelText(/region/i)).toHaveLength(1);
      expect(new FormData(form as HTMLFormElement).get("region")).toBe("r1");
    });

    it("still submits the filters when the sheet has never been opened", () => {
      pretendPhone();
      renderBar();
      const form = searchBox().closest("form")!;
      const data = new FormData(form);
      expect(data.get("q")).toBe("apples");
      expect(data.get("region")).toBe("r1");
    });

    it("closes the sheet from its close button", () => {
      pretendPhone();
      renderBar();
      const trigger = screen.getByRole("button", { name: "Filters" });
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("puts the search box in a pop-up behind a search button, not on the page", () => {
      pretendPhone();
      renderBar();
      const popup = document.querySelector('dialog[aria-label="Search"]')!;
      // The only search box is the pop-up's, still in the same form.
      expect(screen.getAllByRole("searchbox", { hidden: true })).toHaveLength(
        1,
      );
      expect(popup).toContainElement(searchBox());
      expect(popup).not.toHaveAttribute("open");
      expect(searchBox().closest("form")).toHaveAttribute("action", "/stories");

      const trigger = screen.getByRole("button", { name: "Search: apples" });
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(searchBox()).toHaveFocus();

      fireEvent.click(screen.getByRole("button", { name: "Done" }));
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("shows the active search's words on the button, and an icon alone without one", () => {
      pretendPhone();
      const { unmount } = renderBar();
      expect(
        screen.getByRole("button", { name: "Search: apples" }),
      ).toHaveTextContent("apples");
      unmount();

      render(
        <FilterBar
          regions={regions}
          destinations={destinations}
          tags={tags}
          current={{}}
        />,
      );
      expect(screen.getByRole("button", { name: "Search" })).toHaveTextContent(
        "",
      );
    });

    it("closes the pop-up when the search is submitted with Enter", () => {
      pretendPhone();
      renderBar();
      const trigger = screen.getByRole("button", { name: "Search: apples" });
      fireEvent.click(trigger);
      fireEvent.submit(searchBox().closest("form")!);
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("search as you type", () => {
    afterEach(() => {
      vi.useRealTimers();
      replace.mockReset();
    });

    const renderBar = (current = {}) =>
      render(
        <FilterBar
          regions={regions}
          destinations={destinations}
          tags={tags}
          current={current}
        />,
      );

    it("searches after a short pause, from the first letter", () => {
      vi.useFakeTimers();
      renderBar();
      fireEvent.change(searchBox(), {
        target: { value: "k" },
      });
      expect(replace).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(replace).toHaveBeenCalledWith("/stories?q=k", { scroll: false });
    });

    it("waits for typing to pause instead of searching every letter", () => {
      vi.useFakeTimers();
      renderBar();
      const box = searchBox();
      for (const value of ["k", "ki", "kiw", "kiwi"]) {
        fireEvent.change(box, { target: { value } });
        act(() => vi.advanceTimersByTime(100));
      }
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith("/stories?q=kiwi", {
        scroll: false,
      });
    });

    it("keeps the other active filters", () => {
      vi.useFakeTimers();
      renderBar({ region: "r1", tag: "t2" });
      fireEvent.change(searchBox(), {
        target: { value: "farm" },
      });
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      const [url] = replace.mock.calls[0];
      const params = new URL(url, "http://x").searchParams;
      expect(params.get("q")).toBe("farm");
      expect(params.get("region")).toBe("r1");
      expect(params.get("tag")).toBe("t2");
    });

    it("clearing the box shows every story again", () => {
      vi.useFakeTimers();
      renderBar({ q: "farm" });
      fireEvent.change(searchBox(), {
        target: { value: "" },
      });
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(replace).toHaveBeenCalledWith("/stories", { scroll: false });
    });
  });
});
