import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(() => "/"),
}));
vi.mock("next/navigation", () => ({ usePathname: usePathnameMock }));

import { HeaderBrand } from "./header-brand";

beforeEach(() => {
  usePathnameMock.mockReturnValue("/");
});

describe("HeaderBrand", () => {
  it("shows the Kakinotes wordmark where the page has no bar title", () => {
    render(<HeaderBrand />);
    const home = screen.getByRole("link", { name: "Kakinotes" });
    expect(home).toHaveAttribute("href", "/");
    expect(within(home).getByText("Kakinotes")).not.toHaveClass(
      "max-md:sr-only",
    );
    // The wordmark opts into the Fredoka display rule in globals.css.
    expect(within(home).getByText("Kakinotes")).toHaveClass("nf-display");
  });

  it("names a label page in the bar on phones, keeping the logo link", () => {
    usePathnameMock.mockReturnValue("/my-stories");
    const { container } = render(<HeaderBrand />);

    // The logo still links home and keeps its accessible name; only the
    // drawn wordmark gives way on a phone.
    const home = screen.getByRole("link", { name: "Kakinotes" });
    expect(within(home).getByText("Kakinotes")).toHaveClass("max-md:sr-only");

    // The bar title is presentation only (the page's own <h1> carries the
    // name for assistive tech) and phone-only.
    const barTitle = container.querySelector("span[aria-hidden='true']")!;
    expect(barTitle).toHaveTextContent("My Stories");
    expect(barTitle).toHaveClass("md:hidden", "truncate");
    // A <span>, so it opts into the Fredoka display rule in globals.css.
    expect(barTitle).toHaveClass("nf-display");
  });

  it("swaps the logo for a back arrow on a phone sub-page", () => {
    usePathnameMock.mockReturnValue("/my-photos");
    render(<HeaderBrand />);
    const back = screen.getByRole("link", { name: "Back to My Stories" });
    expect(back).toHaveAttribute("href", "/my-stories");
    expect(back).toHaveClass("md:hidden");
    // The logo stays for desktop, hidden on a phone behind the arrow.
    expect(screen.getByRole("link", { name: "Kakinotes" })).toHaveClass(
      "max-md:hidden",
    );
  });

  it("keeps the logo beside the arrow on a story page", () => {
    usePathnameMock.mockReturnValue("/stories/abc/preview");
    render(<HeaderBrand />);
    expect(screen.getByRole("link", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kakinotes" })).not.toHaveClass(
      "max-md:hidden",
    );
  });

  it("shows no back arrow on a top-level page", () => {
    usePathnameMock.mockReturnValue("/my-stories");
    render(<HeaderBrand />);
    expect(
      screen.queryByRole("link", { name: /^back to/i }),
    ).not.toBeInTheDocument();
  });

  it("links the logo to the country home it is given", () => {
    usePathnameMock.mockReturnValue("/cn/stories");
    render(<HeaderBrand homeHref="/cn" />);
    expect(screen.getByRole("link", { name: "Kakinotes" })).toHaveAttribute(
      "href",
      "/cn",
    );
  });

  it("on a story page keeps the wordmark, then shows the story title once it scrolls away", () => {
    usePathnameMock.mockReturnValue("/stories/wharariki-beach");
    const page = document.createElement("main");
    const heading = document.createElement("h1");
    heading.textContent = "Wharariki Beach";
    page.append(heading);
    document.body.append(page);
    let headingBottom = 300;
    heading.getBoundingClientRect = () =>
      ({ bottom: headingBottom }) as DOMRect;

    const { container } = render(<HeaderBrand />);
    // At the top: the word is back beside the logo, no bar title.
    const home = screen.getByRole("link", { name: "Kakinotes" });
    expect(within(home).getByText("Kakinotes")).not.toHaveClass(
      "max-md:sr-only",
    );
    expect(container.querySelector(".nf-bar-title")).toBeNull();

    // Scrolled until the heading is above the top: the title takes over.
    headingBottom = -10;
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    return vi.waitFor(() => {
      expect(container.querySelector(".nf-bar-title")).toHaveTextContent(
        "Wharariki Beach",
      );
      expect(container.querySelector(".nf-bar-title")).toHaveClass(
        "nf-display",
      );
      page.remove();
    });
  });
});
